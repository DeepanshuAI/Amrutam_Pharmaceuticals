import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../utils/hash.js';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding sample database data...');

  const passwordHash = await hashPassword('Password@1234');

  // 1. Seed Patients
  const patient1 = await prisma.user.upsert({
    where: { email: 'patient1@amrutam.com' },
    update: {},
    create: {
      email: 'patient1@amrutam.com',
      passwordHash,
      role: 'PATIENT',
      profile: {
        create: {
          firstName: 'Amit',
          lastName: 'Sharma',
          phoneNumber: '9876543210',
          gender: 'MALE',
        },
      },
    },
  });

  const patient2 = await prisma.user.upsert({
    where: { email: 'patient2@amrutam.com' },
    update: {},
    create: {
      email: 'patient2@amrutam.com',
      passwordHash,
      role: 'PATIENT',
      profile: {
        create: {
          firstName: 'Priya',
          lastName: 'Patel',
          phoneNumber: '9876543211',
          gender: 'FEMALE',
        },
      },
    },
  });

  console.log('Patients seeded successfully.');

  // 2. Seed Doctors
  const docUsersData = [
    {
      email: 'dr.ayush@amrutam.com',
      firstName: 'Ayush',
      lastName: 'Verma',
      specialization: 'Dermatology',
      qualifications: 'MD - Dermatology, MBBS',
      yearsOfExperience: 8,
      consultationFee: 600,
      biography: 'Specialist in skin, hair, and cosmetic treatments with over 8 years of clinical experience.',
      consultationMode: 'VIDEO',
      languages: ['English', 'Hindi'],
    },
    {
      email: 'dr.sneha@amrutam.com',
      firstName: 'Sneha',
      lastName: 'Reddy',
      specialization: 'Cardiology',
      qualifications: 'DM - Cardiology, MD, MBBS',
      yearsOfExperience: 12,
      consultationFee: 800,
      biography: 'Renowned cardiologist with extensive expertise in interventional cardiology and heart health.',
      consultationMode: 'VIDEO',
      languages: ['English', 'Telugu', 'Hindi'],
    },
    {
      email: 'dr.vikram@amrutam.com',
      firstName: 'Vikram',
      lastName: 'Mehta',
      specialization: 'General Medicine',
      qualifications: 'MD - General Medicine, MBBS',
      yearsOfExperience: 15,
      consultationFee: 400,
      biography: 'Experienced physician focusing on chronic disease management and general wellness consultation.',
      consultationMode: 'IN_CLINIC',
      languages: ['English', 'Gujarati', 'Hindi'],
    },
  ];

  const doctorsList = [];

  for (const doc of docUsersData) {
    const user = await prisma.user.upsert({
      where: { email: doc.email },
      update: {},
      create: {
        email: doc.email,
        passwordHash,
        role: 'DOCTOR',
        profile: {
          create: {
            firstName: doc.firstName,
            lastName: doc.lastName,
          },
        },
      },
    });

    const doctor = await prisma.doctor.upsert({
      where: { userId: user.id },
      update: { verified: true },
      create: {
        userId: user.id,
        specialization: doc.specialization,
        qualifications: doc.qualifications,
        yearsOfExperience: doc.yearsOfExperience,
        consultationFee: doc.consultationFee,
        biography: doc.biography,
        consultationMode: doc.consultationMode as any,
        languages: doc.languages,
        verified: true,
      },
    });

    doctorsList.push(doctor);
  }

  console.log('Doctors seeded successfully.');

  // 3. Seed Slots & Appointments for each doctor
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Helper to construct slots
  const makeTime = (baseDate: Date, hour: number, minute: number) => {
    const d = new Date(baseDate);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  for (const doc of doctorsList) {
    // Delete existing slots to prevent unique/overlap issues during seeding
    await prisma.availabilitySlot.deleteMany({
      where: { doctorId: doc.id },
    });

    // Create Availability Slots
    const slotTimes = [
      { start: [9, 0], end: [9, 30] },
      { start: [10, 0], end: [10, 30] },
      { start: [11, 0], end: [11, 30] },
      { start: [14, 0], end: [14, 30] },
      { start: [15, 0], end: [15, 30] },
    ];

    const slotsCreatedToday = [];
    const slotsCreatedTomorrow = [];

    // Today slots
    for (const time of slotTimes) {
      const slot = await prisma.availabilitySlot.create({
        data: {
          doctorId: doc.id,
          startTime: makeTime(today, time.start[0]!, time.start[1]!),
          endTime: makeTime(today, time.end[0]!, time.end[1]!),
          status: 'AVAILABLE',
        },
      });
      slotsCreatedToday.push(slot);
    }

    // Tomorrow slots
    for (const time of slotTimes) {
      const slot = await prisma.availabilitySlot.create({
        data: {
          doctorId: doc.id,
          startTime: makeTime(tomorrow, time.start[0]!, time.start[1]!),
          endTime: makeTime(tomorrow, time.end[0]!, time.end[1]!),
          status: 'AVAILABLE',
        },
      });
      slotsCreatedTomorrow.push(slot);
    }

    // Create some appointments to simulate active systems
    if (doc.specialization === 'Dermatology') {
      // Confirmed appointment tomorrow 9:00 slot
      const slot = slotsCreatedTomorrow[0]!;
      await prisma.availabilitySlot.update({
        where: { id: slot.id },
        data: { status: 'BOOKED' },
      });
      await prisma.appointment.create({
        data: {
          patientId: patient1.id,
          doctorId: doc.id,
          slotId: slot.id,
          status: 'CONFIRMED',
          paymentReference: 'PAY_MOCK_111111',
          scheduledStart: slot.startTime,
          scheduledEnd: slot.endTime,
          confirmedAt: new Date(),
        },
      });
    } else if (doc.specialization === 'Cardiology') {
      // Completed appointment today 10:00 slot
      const slot = slotsCreatedToday[1]!;
      await prisma.availabilitySlot.update({
        where: { id: slot.id },
        data: { status: 'BOOKED' },
      });
      await prisma.appointment.create({
        data: {
          patientId: patient2.id,
          doctorId: doc.id,
          slotId: slot.id,
          status: 'COMPLETED',
          paymentReference: 'PAY_MOCK_222222',
          scheduledStart: slot.startTime,
          scheduledEnd: slot.endTime,
          confirmedAt: new Date(),
          startedAt: new Date(),
          completedAt: new Date(),
        },
      });
    } else if (doc.specialization === 'General Medicine') {
      // Cancelled appointment today 14:00 slot
      const slot = slotsCreatedToday[3]!;
      // For cancelled appointments, slot status is AVAILABLE again
      await prisma.appointment.create({
        data: {
          patientId: patient1.id,
          doctorId: doc.id,
          slotId: slot.id,
          status: 'CANCELLED',
          cancellationReason: 'Doctor unavailable',
          scheduledStart: slot.startTime,
          scheduledEnd: slot.endTime,
          cancelledAt: new Date(),
        },
      });
    }
  }

  console.log('Slots & Appointments seeded successfully.');
  console.log('Sample seeding completed.');
}

main()
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect();
  });
