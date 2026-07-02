import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { MedicineAPI } from '../services/api.service';
import Button from '../components/Common/Button';
import Card from '../components/Common/Card';
import Modal from '../components/Common/Modal';

const initialForm = { name: '', dosage: '', frequency: 'daily', reminderTime: '', startDate: new Date().toISOString().slice(0, 10), endDate: '', notes: '', status: 'active' };
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : 'Not set';

const Medicines = () => {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(initialForm);

  const loadMedicines = async () => {
    try {
      setLoading(true);
      const response = await MedicineAPI.getAll(filter === 'all' ? undefined : { status: filter });
      setMedicines(response.data);
    } catch (error) { toast.error(error.response?.data?.message || 'Could not load medicines'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadMedicines(); }, [filter]);
  const stats = useMemo(() => ({ total: medicines.length, active: medicines.filter((i) => i.status === 'active').length, taken: medicines.filter((i) => i.taken).length }), [medicines]);
  const handleChange = (e) => setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
  const openCreate = () => { setEditing(null); setForm(initialForm); setIsModalOpen(true); };
  const openEdit = (medicine) => { setEditing(medicine); setForm({ name: medicine.name || '', dosage: medicine.dosage || '', frequency: medicine.frequency || 'daily', reminderTime: medicine.reminderTime || '', startDate: medicine.startDate ? medicine.startDate.slice(0, 10) : '', endDate: medicine.endDate ? medicine.endDate.slice(0, 10) : '', notes: medicine.notes || '', status: medicine.status || 'active' }); setIsModalOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = { ...form, endDate: form.endDate || null };
      if (editing) { await MedicineAPI.update(editing._id, payload); toast.success('Medicine updated'); }
      else { await MedicineAPI.create(payload); toast.success('Medicine added'); }
      setIsModalOpen(false); await loadMedicines();
    } catch (error) { toast.error(error.response?.data?.message || 'Could not save medicine'); }
    finally { setSaving(false); }
  };

  const markTaken = async (id) => { try { await MedicineAPI.markTaken(id); toast.success('Marked as taken'); await loadMedicines(); } catch (error) { toast.error(error.response?.data?.message || 'Could not mark medicine'); } };
  const deleteMedicine = async (id) => { if (!window.confirm('Delete this medicine?')) return; try { await MedicineAPI.delete(id); toast.success('Medicine deleted'); await loadMedicines(); } catch (error) { toast.error(error.response?.data?.message || 'Could not delete medicine'); } };

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><h1 className="text-3xl font-bold text-gray-900">Medicines</h1><p className="text-lg text-gray-600">Manage medication schedules and mark doses as taken.</p></div><Button onClick={openCreate}>Add Medicine</Button></div>
    <div className="grid gap-4 md:grid-cols-3"><Card title={stats.total.toString()} subtitle="Total medicines"/><Card title={stats.active.toString()} subtitle="Active medicines"/><Card title={stats.taken.toString()} subtitle="Taken today"/></div>
    <div className="flex flex-wrap gap-3">{['all','active','completed','expired'].map((status) => <button key={status} onClick={() => setFilter(status)} className={`rounded-lg px-4 py-2 text-lg font-semibold ${filter === status ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 border border-gray-300'}`}>{status.charAt(0).toUpperCase() + status.slice(1)}</button>)}</div>
    {loading ? <Card><p className="text-large">Loading medicines...</p></Card> : medicines.length === 0 ? <Card><p className="text-large">No medicines found. Add your first medicine to get started.</p></Card> : <div className="grid gap-4 xl:grid-cols-2">{medicines.map((medicine) => <Card key={medicine._id} className="space-y-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-2xl font-bold text-gray-900">{medicine.name}</h2><p className="text-lg text-gray-600">{medicine.dosage} at {medicine.reminderTime}</p></div><span className="self-start rounded-full bg-blue-100 px-3 py-1 text-base font-semibold text-blue-800">{medicine.status}</span></div><div className="grid gap-2 text-lg text-gray-700 sm:grid-cols-2"><p><strong>Frequency:</strong> {medicine.frequency}</p><p><strong>Start:</strong> {formatDate(medicine.startDate)}</p><p><strong>End:</strong> {formatDate(medicine.endDate)}</p><p><strong>Taken:</strong> {medicine.taken ? 'Yes' : 'No'}</p></div>{medicine.notes && <p className="text-lg text-gray-700"><strong>Notes:</strong> {medicine.notes}</p>}<div className="flex flex-wrap gap-3"><Button size="small" variant="success" onClick={() => markTaken(medicine._id)}>Mark Taken</Button><Button size="small" variant="secondary" onClick={() => openEdit(medicine)}>Edit</Button><Button size="small" variant="danger" onClick={() => deleteMedicine(medicine._id)}>Delete</Button></div></Card>)}</div>}
    <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editing ? 'Edit Medicine' : 'Add Medicine'}><form onSubmit={handleSubmit} className="space-y-4"><input className="input-large" name="name" placeholder="Medicine name" value={form.name} onChange={handleChange} required/><input className="input-large" name="dosage" placeholder="Dosage, e.g. 500 mg" value={form.dosage} onChange={handleChange} required/><div className="grid gap-4 sm:grid-cols-2"><select className="input-large" name="frequency" value={form.frequency} onChange={handleChange}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="as-needed">As needed</option></select><input className="input-large" type="time" name="reminderTime" value={form.reminderTime} onChange={handleChange} required/></div><div className="grid gap-4 sm:grid-cols-2"><input className="input-large" type="date" name="startDate" value={form.startDate} onChange={handleChange} required/><input className="input-large" type="date" name="endDate" value={form.endDate} onChange={handleChange}/></div>{editing && <select className="input-large" name="status" value={form.status} onChange={handleChange}><option value="active">Active</option><option value="completed">Completed</option><option value="expired">Expired</option></select>}<textarea className="input-large min-h-[120px]" name="notes" placeholder="Notes" value={form.notes} onChange={handleChange}/><div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button><Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Add Medicine'}</Button></div></form></Modal>
  </div>;
};
export default Medicines;
