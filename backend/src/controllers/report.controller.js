const Report = require('../models/Report.model');
const Medicine = require('../models/Medicine.model');
const Appointment = require('../models/Appointment.model');
const Task = require('../models/Task.model');

exports.getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Get daily data
    const [medicines, appointments, tasks] = await Promise.all([
      Medicine.find({
        userId: req.userId,
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      }),
      Appointment.find({
        userId: req.userId,
        date: { $gte: startOfDay, $lte: endOfDay }
      }),
      Task.find({
        userId: req.userId,
        createdAt: { $gte: startOfDay, $lte: endOfDay }
      })
    ]);

    const report = {
      date: targetDate,
      medicines: {
        total: medicines.length,
        taken: medicines.filter(m => m.taken).length,
        missed: medicines.filter(m => !m.taken && m.status === 'active').length
      },
      appointments: {
        total: appointments.length,
        attended: appointments.filter(a => a.attended).length,
        missed: appointments.filter(a => a.status === 'missed').length
      },
      tasks: {
        total: tasks.length,
        completed: tasks.filter(t => t.status === 'completed').length,
        pending: tasks.filter(t => t.status === 'pending').length
      }
    };

    // Calculate adherence
    report.medicines.adherence = report.medicines.total > 0
      ? Math.round((report.medicines.taken / report.medicines.total) * 100)
      : 0;
    report.tasks.completion = report.tasks.total > 0
      ? Math.round((report.tasks.completed / report.tasks.total) * 100)
      : 0;
    report.appointments.attendance = report.appointments.total > 0
      ? Math.round((report.appointments.attended / report.appointments.total) * 100)
      : 0;

    res.json(report);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getWeeklyReport = async (req, res) => {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    const reports = await Report.find({
      userId: req.userId,
      type: 'daily',
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: 1 });

    res.json({
      startDate,
      endDate,
      reports,
      summary: {
        totalMedicines: reports.reduce((sum, r) => sum + r.data.medicines.total, 0),
        totalTasks: reports.reduce((sum, r) => sum + r.data.tasks.total, 0),
        averageAdherence: Math.round(
          reports.reduce((sum, r) => sum + r.data.medicines.adherence, 0) / reports.length
        )
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getMonthlyReport = async (req, res) => {
  try {
    const { month, year } = req.query;
    const targetMonth = month || new Date().getMonth() + 1;
    const targetYear = year || new Date().getFullYear();

    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0);

    const reports = await Report.find({
      userId: req.userId,
      type: 'daily',
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: 1 });

    res.json({
      month: targetMonth,
      year: targetYear,
      reports,
      summary: {
        totalDays: reports.length,
        averageAdherence: Math.round(
          reports.reduce((sum, r) => sum + r.data.medicines.adherence, 0) / reports.length
        ),
        totalTasksCompleted: reports.reduce((sum, r) => sum + r.data.tasks.completed, 0),
        totalAppointmentsAttended: reports.reduce((sum, r) => sum + r.data.appointments.attended, 0)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAdherenceReport = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const medicines = await Medicine.find({
      userId: req.userId,
      startDate: { $gte: startDate }
    });

    const adherence = {
      total: medicines.length,
      taken: medicines.filter(m => m.taken).length,
      missed: medicines.filter(m => !m.taken && m.status === 'active').length,
      percentage: medicines.length > 0
        ? Math.round((medicines.filter(m => m.taken).length / medicines.length) * 100)
        : 0
    };

    res.json(adherence);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.exportReport = async (req, res) => {
  try {
    const { startDate, endDate, format = 'json' } = req.query;
    
    // Implementation for exporting reports (CSV, PDF, etc.)
    // This would be a more complex implementation
    
    res.json({
      message: 'Export functionality',
      data: {
        startDate,
        endDate,
        format
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getUserReport = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Check if caregiver has access to this user
    // Implementation would check caregiver relationship
    
    const reports = await Report.find({
      userId,
      type: 'daily'
    }).sort({ date: -1 }).limit(30);

    res.json({
      userId,
      reports,
      summary: {
        averageAdherence: Math.round(
          reports.reduce((sum, r) => sum + r.data.medicines.adherence, 0) / reports.length
        ),
        totalTasksCompleted: reports.reduce((sum, r) => sum + r.data.tasks.completed, 0)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('userId', 'fullName email')
      .sort({ date: -1 })
      .limit(100);

    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};