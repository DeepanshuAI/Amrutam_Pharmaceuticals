import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database.js';
import { sendSuccess } from '../../utils/response.js';
import { AppError } from '../../middleware/errorHandler.js';

export const getDashboardMetrics = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { role, sub: userId } = req.user;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    let metrics: any = { role };

    if (role === 'PATIENT') {
      const [
        upcomingAppointments,
        completedConsultations,
        activePrescriptions,
        recentAppointments,
        recentPrescriptions,
      ] = await Promise.all([
        prisma.appointment.count({
          where: {
            patientId: userId,
            status: 'CONFIRMED',
            scheduledStart: { gte: now },
          },
        }),
        prisma.appointment.count({
          where: {
            patientId: userId,
            status: 'COMPLETED',
          },
        }),
        prisma.prescription.count({
          where: {
            patientId: userId,
          },
        }),
        prisma.appointment.findMany({
          where: { patientId: userId },
          take: 3,
          orderBy: { createdAt: 'desc' },
          include: {
            doctor: {
              include: {
                user: {
                  select: {
                    profile: {
                      select: { firstName: true, lastName: true },
                    },
                  },
                },
              },
            },
          },
        }),
        prisma.prescription.findMany({
          where: { patientId: userId },
          take: 2,
          orderBy: { createdAt: 'desc' },
          include: {
            doctor: {
              include: {
                user: {
                  select: {
                    profile: {
                      select: { firstName: true, lastName: true },
                    },
                  },
                },
              },
            },
          },
        }),
      ]);

      // Map combined recent activity feed
      const activityFeed: any[] = [];

      recentAppointments.forEach((apt) => {
        const docName = `Dr. ${apt.doctor.user?.profile?.firstName || ''} ${apt.doctor.user?.profile?.lastName || ''}`.trim();
        activityFeed.push({
          id: `apt-${apt.id}`,
          title: `Appointment ${apt.status.toLowerCase()} with ${docName}`,
          date: apt.createdAt.toISOString(),
          type: 'APPOINTMENT',
        });
      });

      recentPrescriptions.forEach((rx) => {
        const docName = `Dr. ${rx.doctor.user?.profile?.firstName || ''} ${rx.doctor.user?.profile?.lastName || ''}`.trim();
        activityFeed.push({
          id: `rx-${rx.id}`,
          title: `New prescription issued by ${docName}`,
          date: rx.createdAt.toISOString(),
          type: 'PRESCRIPTION',
        });
      });

      // Sort chronological
      activityFeed.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      metrics = {
        role,
        upcomingAppointments,
        completedConsultations,
        activePrescriptions,
        recentActivity: activityFeed.slice(0, 5),
      };
    } else if (role === 'DOCTOR') {
      const doctor = await prisma.doctor.findUnique({
        where: { userId },
      });

      if (!doctor) {
        throw new AppError('Doctor profile not found', 404, 'NOT_FOUND');
      }

      const [
        todaysAppointments,
        patientCounts,
        availableSlots,
        completedConsultations,
        recentBookings,
      ] = await Promise.all([
        prisma.appointment.count({
          where: {
            doctorId: doctor.id,
            status: { in: ['CONFIRMED', 'CONSULTATION_STARTED'] },
            scheduledStart: { gte: todayStart, lte: todayEnd },
          },
        }),
        prisma.appointment.findMany({
          where: { doctorId: doctor.id },
          select: { patientId: true },
          distinct: ['patientId'],
        }),
        prisma.availabilitySlot.count({
          where: {
            doctorId: doctor.id,
            status: 'AVAILABLE',
            startTime: { gte: now },
          },
        }),
        prisma.appointment.count({
          where: {
            doctorId: doctor.id,
            status: 'COMPLETED',
          },
        }),
        prisma.appointment.findMany({
          where: { doctorId: doctor.id },
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            patient: {
              select: {
                profile: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
        }),
      ]);

      const activityFeed = recentBookings.map((apt) => {
        const patName = `${apt.patient.profile?.firstName || ''} ${apt.patient.profile?.lastName || ''}`.trim() || 'Patient';
        return {
          id: `apt-${apt.id}`,
          title: `Appointment ${apt.status.toLowerCase()} by ${patName}`,
          date: apt.createdAt.toISOString(),
          type: 'APPOINTMENT',
        };
      });

      metrics = {
        role,
        todaysAppointments,
        totalPatients: patientCounts.length,
        availableSlots,
        completedConsultations,
        recentActivity: activityFeed,
      };
    } else if (role === 'ADMIN') {
      const [
        totalUsers,
        totalDoctors,
        totalAppointments,
        totalConsultations,
        totalPrescriptions,
        auditLogCount,
        completedApts,
        recentLogs,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.doctor.count({ where: { verified: true } }),
        prisma.appointment.count(),
        prisma.appointment.count({ where: { status: 'COMPLETED' } }),
        prisma.prescription.count(),
        prisma.auditLog.count(),
        prisma.appointment.findMany({
          where: { status: 'COMPLETED' },
          select: {
            doctor: {
              select: { consultationFee: true },
            },
          },
        }),
        prisma.auditLog.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { email: true },
            },
          },
        }),
      ]);

      const revenue = completedApts.reduce((sum, apt) => sum + apt.doctor.consultationFee, 0);

      const activityFeed = recentLogs.map((log) => {
        const userEmail = log.user?.email || 'System';
        return {
          id: `log-${log.id}`,
          title: `${log.action} action performed by ${userEmail}`,
          date: log.createdAt.toISOString(),
          type: 'SECURITY',
        };
      });

      metrics = {
        role,
        totalUsers,
        totalDoctors,
        totalAppointments,
        totalConsultations,
        totalPrescriptions,
        auditLogCount,
        revenue,
        recentActivity: activityFeed,
      };
    }

    // Add log details for task requirements
    console.log(`[DASHBOARD_API] Metrics computed for ${role} (${userId}):`, JSON.stringify(metrics, null, 2));

    sendSuccess(res, metrics, 'Dashboard metrics computed successfully');
  } catch (err) {
    next(err);
  }
};
