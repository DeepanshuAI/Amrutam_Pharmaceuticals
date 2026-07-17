import React, { useState, useEffect } from 'react';
import { prescriptionApi, type Prescription, type PrescriptionMedication } from '../../api/prescription.api.js';
import { adminApi, type AdminUser } from '../../api/admin.api.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/DashboardLayout.js';
import { Button } from '../../components/ui/Button.js';
import { Input } from '../../components/ui/Input.js';
import { FormField } from '../../components/ui/FormField.js';
import { Badge } from '../../components/ui/Badge.js';
import { Alert } from '../../components/ui/Alert.js';
import { FileText, Plus, Trash, Stethoscope, User, Calendar, PlusCircle } from 'lucide-react';

export const PrescriptionsPage: React.FC = () => {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [patients, setPatients] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form states for creating a prescription (Doctor only)
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  const [medications, setMedications] = useState<PrescriptionMedication[]>([
    { name: '', dosage: '', frequency: '', duration: '' }
  ]);
  const [saving, setSaving] = useState<boolean>(false);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await prescriptionApi.getPrescriptions();
      setPrescriptions(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load prescriptions');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const data = await adminApi.getUsers();
      // Filter out only patient users
      setPatients(data.filter((u) => u.role === 'PATIENT'));
    } catch (err) {
      console.error('Failed to load patients for dropdown', err);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
    if (user?.role === 'DOCTOR') {
      fetchPatients();
    }
  }, [user]);

  const handleAddMedication = () => {
    setMedications([...medications, { name: '', dosage: '', frequency: '', duration: '' }]);
  };

  const handleRemoveMedication = (index: number) => {
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleMedicationChange = (index: number, field: keyof PrescriptionMedication, value: string) => {
    const updated = medications.map((med, i) => {
      if (i === index) {
        return { ...med, [field]: value };
      }
      return med;
    });
    setMedications(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) {
      setError('Please select a patient');
      return;
    }

    const validMeds = medications.filter((m) => m.name.trim() !== '');
    if (validMeds.length === 0) {
      setError('At least one medication is required');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await prescriptionApi.createPrescription({
        patientId: selectedPatientId,
        medications: validMeds,
        instructions,
      });
      // Reset form
      setSelectedPatientId('');
      setInstructions('');
      setMedications([{ name: '', dosage: '', frequency: '', duration: '' }]);
      setShowAddForm(false);
      // Reload prescriptions
      await fetchPrescriptions();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save prescription');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
              <FileText className="h-7 w-7 text-brand-600" />
              <span>Prescriptions Records</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View and manage clinical drug prescriptions.
            </p>
          </div>
          {user?.role === 'DOCTOR' && !showAddForm && (
            <Button
              onClick={() => setShowAddForm(true)}
              className="flex items-center space-x-2 bg-brand-600 text-white"
            >
              <Plus className="h-5 w-5" />
              <span>New Prescription</span>
            </Button>
          )}
        </div>

        {error && <Alert type="error" message={error} className="mb-6" />}

        {showAddForm && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 mb-8 max-w-3xl">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center space-x-2">
              <PlusCircle className="h-5.5 w-5.5 text-brand-600" />
              <span>Issue New Prescription</span>
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <FormField label="Select Patient" required>
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="block w-full rounded-lg border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm"
                  required
                >
                  <option value="">-- Choose Patient Account --</option>
                  {patients.map((pat) => (
                    <option key={pat.id} value={pat.id}>
                      {pat.profile?.firstName} {pat.profile?.lastName} ({pat.email})
                    </option>
                  ))}
                </select>
              </FormField>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Medications & Dosages
                </label>
                <div className="space-y-3">
                  {medications.map((med, index) => (
                    <div key={index} className="flex flex-wrap gap-2.5 items-end border border-slate-100 p-3 rounded-lg bg-slate-50">
                      <div className="flex-1 min-w-[150px]">
                        <label className="block text-xs text-slate-500 mb-1">Medication Name</label>
                        <Input
                          value={med.name}
                          onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                          placeholder="e.g. Paracetamol"
                          required
                        />
                      </div>
                      <div className="w-24">
                        <label className="block text-xs text-slate-500 mb-1">Dosage</label>
                        <Input
                          value={med.dosage}
                          onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                          placeholder="e.g. 500mg"
                          required
                        />
                      </div>
                      <div className="w-36">
                        <label className="block text-xs text-slate-500 mb-1">Frequency</label>
                        <Input
                          value={med.frequency}
                          onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                          placeholder="e.g. Twice daily"
                          required
                        />
                      </div>
                      <div className="w-28">
                        <label className="block text-xs text-slate-500 mb-1">Duration</label>
                        <Input
                          value={med.duration}
                          onChange={(e) => handleMedicationChange(index, 'duration', e.target.value)}
                          placeholder="e.g. 5 days"
                          required
                        />
                      </div>
                      {medications.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMedication(index)}
                          className="p-2.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddMedication}
                  className="mt-3 flex items-center space-x-1.5 text-sm font-semibold text-brand-600 hover:text-brand-500"
                >
                  <Plus className="h-4.5 w-4.5" />
                  <span>Add Another Medication</span>
                </button>
              </div>

              <FormField label="Instructions / Notes (Optional)">
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Take after meals. Drink plenty of water."
                  rows={3}
                  className="block w-full rounded-lg border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm"
                />
              </FormField>

              <div className="flex justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-brand-600 text-white"
                >
                  {saving ? 'Saving...' : 'Issue Prescription'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent"></div>
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-1">No Prescriptions Available</h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto">
              There are no medical prescriptions recorded in the system.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {prescriptions.map((pr) => (
              <div
                key={pr.id}
                className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex justify-between items-start mb-4 border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                        <FileText className="h-5 w-5" />
                      </span>
                      <div>
                        <h4 className="font-semibold text-slate-900">Rx Prescription</h4>
                        <span className="text-xs text-slate-400 block flex items-center space-x-1">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{new Date(pr.createdAt).toLocaleDateString()}</span>
                        </span>
                      </div>
                    </div>
                    <Badge variant="success">Active</Badge>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <span className="text-xs text-slate-400 block mb-1">PARTICIPANTS</span>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-1.5 text-sm text-slate-700">
                          <Stethoscope className="h-4 w-4 text-slate-400" />
                          <span className="font-medium">Doctor:</span>
                          <span>Dr. {pr.doctor.user?.profile?.firstName} {pr.doctor.user?.profile?.lastName}</span>
                          <span className="text-xs text-slate-500">({pr.doctor.specialization})</span>
                        </div>
                        <div className="flex items-center space-x-1.5 text-sm text-slate-700">
                          <User className="h-4 w-4 text-slate-400" />
                          <span className="font-medium">Patient:</span>
                          <span>{pr.patient.profile?.firstName} {pr.patient.profile?.lastName}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="text-xs text-slate-400 block mb-2">PRESCRIBED MEDICATIONS</span>
                      <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden bg-slate-50/50">
                        {pr.medications.map((med, i) => (
                          <div key={i} className="p-2.5 text-sm flex justify-between items-center">
                            <div>
                              <span className="font-semibold text-slate-800">{med.name}</span>
                              <span className="text-xs text-slate-500 block">Dosage: {med.dosage}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-medium text-slate-600 block">{med.frequency}</span>
                              <span className="text-xxs text-slate-400 block">{med.duration}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {pr.instructions && (
                      <div>
                        <span className="text-xs text-slate-400 block mb-1">INSTRUCTIONS</span>
                        <p className="text-sm text-slate-600 bg-amber-50/50 border border-amber-100 p-2.5 rounded-lg italic">
                          "{pr.instructions}"
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
