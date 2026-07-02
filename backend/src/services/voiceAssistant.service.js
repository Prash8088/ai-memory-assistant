// backend/src/services/voiceAssistant.service.js
const { Configuration, OpenAIApi } = require('openai');
const Medicine = require('../models/Medicine.model');
const Appointment = require('../models/Appointment.model');
const Task = require('../models/Task.model');
const EmergencyContact = require('../models/EmergencyContact.model');
const Notification = require('../models/Notification.model');

class VoiceAssistantService {
  constructor() {
    const configuration = new Configuration({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.openai = new OpenAIApi(configuration);
  }

  async processCommand(command, userId) {
    try {
      // Analyze intent
      const intent = await this.analyzeIntent(command);
      console.log('Intent:', intent);
      
      // Execute action based on intent
      let response;
      switch (intent.type) {
        case 'add_medicine':
          response = await this.handleAddMedicine(intent.parameters, userId);
          break;
        case 'add_appointment':
          response = await this.handleAddAppointment(intent.parameters, userId);
          break;
        case 'add_task':
          response = await this.handleAddTask(intent.parameters, userId);
          break;
        case 'get_medicines':
          response = await this.handleGetMedicines(userId);
          break;
        case 'get_appointments':
          response = await this.handleGetAppointments(userId);
          break;
        case 'get_tasks':
          response = await this.handleGetTasks(userId);
          break;
        case 'call_contact':
          response = await this.handleCallContact(intent.parameters, userId);
          break;
        case 'emergency':
          response = await this.handleEmergency(userId);
          break;
        default:
          response = await this.getGeneralResponse(command, userId);
      }

      return response;
    } catch (error) {
      console.error('Voice Assistant Error:', error);
      return {
        text: "I'm sorry, I couldn't process your request. Please try again.",
        action: null
      };
    }
  }

  async analyzeIntent(command) {
    try {
      const localIntent = this.analyzeIntentLocally(command);
      if (localIntent.type !== 'general') {
        return localIntent;
      }

      if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key') {
        return localIntent;
      }

      const prompt = `
        Analyze the following command and extract intent and parameters:
        Command: "${command}"
        
        Return as JSON:
        {
          "type": "add_medicine|add_appointment|add_task|get_medicines|get_appointments|get_tasks|call_contact|emergency|general",
          "parameters": {
            "name": "",
            "dosage": "",
            "frequency": "",
            "time": "",
            "date": "",
            "doctor": "",
            "hospital": "",
            "contact": "",
            "title": "",
            "description": ""
          }
        }
      `;

      const response = await this.openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "You are a helpful assistant for elderly people. Extract intent and parameters from commands. For times, use 24-hour format (e.g., 20:00 for 8 PM). For dates, use YYYY-MM-DD format." },
          { role: "user", content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 300
      });

      const result = JSON.parse(response.data.choices[0].message.content);
      return result;
    } catch (error) {
      console.error('Intent analysis error:', error);
      return { type: 'general', parameters: {} };
    }
  }

  analyzeIntentLocally(command) {
    const text = command.toLowerCase().trim();

    if (/\b(emergency|help me|sos|urgent)\b/.test(text)) {
      return { type: 'emergency', parameters: {} };
    }

    if (/\b(call|phone|dial)\b/.test(text)) {
      const contact = command
        .replace(/\b(call|phone|dial)\b/i, '')
        .replace(/\bmy\b/i, '')
        .trim();
      return { type: 'call_contact', parameters: { contact } };
    }

    if (/\b(show|list|what are|tell me|view|get)\b/.test(text) && /\b(medicine|medicines|medication|medications|pills)\b/.test(text)) {
      return { type: 'get_medicines', parameters: {} };
    }

    if (/\b(show|list|what are|tell me|view|get)\b/.test(text) && /\b(appointment|appointments|doctor visits?)\b/.test(text)) {
      return { type: 'get_appointments', parameters: {} };
    }

    if (/\b(show|list|what are|tell me|view|get)\b/.test(text) && /\b(task|tasks|todo|to do)\b/.test(text)) {
      return { type: 'get_tasks', parameters: {} };
    }

    if (/\b(add|create|schedule|set|remind me)\b/.test(text) && /\b(medicine|medicines|medication|pill)\b/.test(text)) {
      return { type: 'add_medicine', parameters: this.extractMedicineParameters(command) };
    }

    if (/\b(add|create|schedule|book)\b/.test(text) && /\b(appointment|doctor|visit)\b/.test(text)) {
      return { type: 'add_appointment', parameters: this.extractAppointmentParameters(command) };
    }

    if (/\b(add|create|schedule|set|remind me)\b/.test(text) && /\b(task|todo|to do|reminder)\b/.test(text)) {
      return { type: 'add_task', parameters: this.extractTaskParameters(command) };
    }

    return { type: 'general', parameters: {} };
  }

  extractMedicineParameters(command) {
    const time = this.extractTime(command);
    const frequency = this.extractFrequency(command);
    let working = command
      .replace(/\b(add|create|schedule|set|remind me to take|remind me)\b/ig, '')
      .replace(/\b(medicine|medicines|medication|pill|tablet)\b/ig, '')
      .replace(/\bat\s+\d{1,2}(:\d{2})?\s*(am|pm)?\b/ig, '')
      .replace(/\bevery\s+(day|week|month)\b/ig, '')
      .replace(/\b(daily|weekly|monthly|as needed|as-needed)\b/ig, '')
      .trim();

    const dosageMatch = working.match(/\b(\d+(\.\d+)?\s*(mg|ml|mcg|g|tablet|tablets|capsule|capsules|drops?|units?))\b/i);
    const dosage = dosageMatch ? dosageMatch[1].trim() : '';
    const name = working
      .replace(dosageMatch?.[0] || '', '')
      .replace(/\bof\b/ig, '')
      .trim();

    return {
      name,
      dosage,
      frequency,
      time
    };
  }

  extractAppointmentParameters(command) {
    const time = this.extractTime(command);
    const date = this.extractDate(command);
    const doctorMatch = command.match(/\b(?:with|doctor|dr\.?)\s+([a-z .]+?)(?=\s+(?:at|on|tomorrow|today|next|in)\b|$)/i);
    const hospitalMatch = command.match(/\b(?:at|in)\s+([a-z .]+?)(?=\s+(?:at\s+\d|on|tomorrow|today|next)\b|$)/i);
    const doctor = doctorMatch ? doctorMatch[1].replace(/^dr\.?\s*/i, '').trim() : '';

    return {
      doctor,
      date,
      time,
      hospital: hospitalMatch ? hospitalMatch[1].trim() : ''
    };
  }

  extractTaskParameters(command) {
    const time = this.extractTime(command);
    let title = command
      .replace(/\b(add|create|schedule|set|remind me to|remind me)\b/ig, '')
      .replace(/\b(task|todo|to do|reminder)\b/ig, '')
      .replace(/\bat\s+\d{1,2}(:\d{2})?\s*(am|pm)?\b/ig, '')
      .trim();

    return {
      title,
      description: '',
      time
    };
  }

  extractFrequency(command) {
    const text = command.toLowerCase();
    if (/\bweekly|every week\b/.test(text)) return 'weekly';
    if (/\bmonthly|every month\b/.test(text)) return 'monthly';
    if (/\bas needed|as-needed|when needed\b/.test(text)) return 'as-needed';
    return 'daily';
  }

  extractDate(command) {
    const text = command.toLowerCase();
    const dateMatch = text.match(/\b\d{4}-\d{2}-\d{2}\b/);
    if (dateMatch) return dateMatch[0];

    const date = new Date();
    if (/\btomorrow\b/.test(text)) {
      date.setDate(date.getDate() + 1);
    }
    return date.toISOString().split('T')[0];
  }

  extractTime(command) {
    const match = command.match(/\b(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
    if (!match) return '';

    let hour = parseInt(match[1], 10);
    const minute = match[2] || '00';
    const period = match[3]?.toLowerCase();

    if (period === 'pm' && hour < 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    if (hour > 23) return '';

    return `${hour.toString().padStart(2, '0')}:${minute}`;
  }

  async handleAddMedicine(params, userId) {
    const { name, dosage, frequency, time } = params;
    
    if (!name || !dosage || !time) {
      return {
        text: "I need the medicine name, dosage, and time to add it. Please try again.",
        action: null
      };
    }

    try {
      const medicine = new Medicine({
        userId,
        name,
        dosage,
        frequency: frequency || 'daily',
        reminderTime: time,
        startDate: new Date()
      });

      await medicine.save();

      await Notification.create({
        userId,
        type: 'system',
        title: 'Medicine Added via Voice',
        message: `Medicine "${name}" with dosage ${dosage} at ${time} has been added.`,
        actionUrl: '/medicines'
      });

      return {
        text: `I've added ${name} with dosage ${dosage} to be taken at ${time}. I'll remind you when it's time.`,
        action: { type: 'medicine_added', data: medicine }
      };
    } catch (error) {
      console.error('Error adding medicine:', error);
      return {
        text: "I had trouble adding the medicine. Please try again or check if the time format is correct.",
        action: null
      };
    }
  }

  async handleAddAppointment(params, userId) {
    const { doctor, date, time, hospital } = params;
    
    if (!doctor || !date || !time) {
      return {
        text: "I need the doctor's name, date, and time for the appointment. Please try again.",
        action: null
      };
    }

    try {
      const appointment = new Appointment({
        userId,
        doctorName: doctor,
        date: new Date(date),
        time,
        hospitalName: hospital || 'Not specified'
      });

      await appointment.save();

      await Notification.create({
        userId,
        type: 'system',
        title: 'Appointment Added via Voice',
        message: `Appointment with Dr. ${doctor} on ${new Date(date).toLocaleDateString()} at ${time} has been added.`,
        actionUrl: '/appointments'
      });

      return {
        text: `I've scheduled an appointment with Dr. ${doctor} for ${new Date(date).toLocaleDateString()} at ${time}. ${hospital ? `At ${hospital}.` : ''}`,
        action: { type: 'appointment_added', data: appointment }
      };
    } catch (error) {
      console.error('Error adding appointment:', error);
      return {
        text: "I had trouble adding the appointment. Please try again.",
        action: null
      };
    }
  }

  async handleAddTask(params, userId) {
    const { title, time, description } = params;
    
    if (!title || !time) {
      return {
        text: "I need the task title and time to add it. Please try again.",
        action: null
      };
    }

    try {
      const task = new Task({
        userId,
        title,
        description: description || '',
        time,
        frequency: 'daily'
      });

      await task.save();

      await Notification.create({
        userId,
        type: 'system',
        title: 'Task Added via Voice',
        message: `Task "${title}" at ${time} has been added.`,
        actionUrl: '/tasks'
      });

      return {
        text: `I've added task "${title}" at ${time}. I'll remind you when it's time.`,
        action: { type: 'task_added', data: task }
      };
    } catch (error) {
      console.error('Error adding task:', error);
      return {
        text: "I had trouble adding the task. Please try again.",
        action: null
      };
    }
  }

  async handleGetMedicines(userId) {
    try {
      const medicines = await Medicine.find({
        userId,
        status: 'active'
      }).sort({ reminderTime: 1 });

      if (medicines.length === 0) {
        return {
          text: "You don't have any medicines scheduled for today. Would you like me to help you add one?",
          action: null
        };
      }

      const list = medicines.map(m => `${m.name} (${m.dosage}) at ${m.reminderTime}`).join(', ');
      return {
        text: `Your medicines for today are: ${list}`,
        action: { type: 'medicines_list', data: medicines }
      };
    } catch (error) {
      console.error('Error getting medicines:', error);
      return {
        text: "I had trouble retrieving your medicines. Please try again.",
        action: null
      };
    }
  }

  async handleGetAppointments(userId) {
    try {
      const appointments = await Appointment.find({
        userId,
        status: 'upcoming'
      }).sort({ date: 1, time: 1 });

      if (appointments.length === 0) {
        return {
          text: "You don't have any upcoming appointments. Would you like me to help you schedule one?",
          action: null
        };
      }

      const list = appointments.map(a => 
        `Dr. ${a.doctorName} on ${a.date.toLocaleDateString()} at ${a.time}`
      ).join(', ');
      
      return {
        text: `Your upcoming appointments are: ${list}`,
        action: { type: 'appointments_list', data: appointments }
      };
    } catch (error) {
      console.error('Error getting appointments:', error);
      return {
        text: "I had trouble retrieving your appointments. Please try again.",
        action: null
      };
    }
  }

  async handleGetTasks(userId) {
    try {
      const tasks = await Task.find({
        userId,
        status: 'pending'
      }).sort({ time: 1 });

      if (tasks.length === 0) {
        return {
          text: "You don't have any pending tasks. Great job staying on top of things!",
          action: null
        };
      }

      const list = tasks.map(t => `${t.title} at ${t.time}`).join(', ');
      return {
        text: `Your pending tasks are: ${list}`,
        action: { type: 'tasks_list', data: tasks }
      };
    } catch (error) {
      console.error('Error getting tasks:', error);
      return {
        text: "I had trouble retrieving your tasks. Please try again.",
        action: null
      };
    }
  }

  async handleCallContact(params, userId) {
    const { contact } = params;
    
    if (!contact) {
      return {
        text: "Who would you like to call? Please say the contact name.",
        action: null
      };
    }

    try {
      const emergencyContact = await EmergencyContact.findOne({
        userId,
        name: { $regex: contact, $options: 'i' }
      });

      if (!emergencyContact) {
        return {
          text: `I couldn't find ${contact} in your emergency contacts. Would you like me to help you add them?`,
          action: null
        };
      }

      return {
        text: `Calling ${emergencyContact.name} at ${emergencyContact.phoneNumber}`,
        action: {
          type: 'call_contact',
          data: emergencyContact
        }
      };
    } catch (error) {
      console.error('Error finding contact:', error);
      return {
        text: "I had trouble finding the contact. Please try again.",
        action: null
      };
    }
  }

  async handleEmergency(userId) {
    try {
      const primaryContact = await EmergencyContact.findOne({
        userId,
        isPrimary: true
      });

      if (!primaryContact) {
        return {
          text: "I couldn't find a primary emergency contact. Please add one in your settings.",
          action: null
        };
      }

      // Send emergency alert
      await Notification.create({
        userId,
        type: 'emergency',
        title: '🚨 Emergency Alert Triggered',
        message: `Emergency alert sent to ${primaryContact.name}`,
        actionUrl: '/emergency-contacts'
      });

      return {
        text: `I've sent an emergency alert to your primary contact ${primaryContact.name}. Help is on the way.`,
        action: {
          type: 'emergency_alert',
          data: primaryContact
        }
      };
    } catch (error) {
      console.error('Error sending emergency:', error);
      return {
        text: "I had trouble sending the emergency alert. Please try again or use the emergency button.",
        action: null
      };
    }
  }

  async getGeneralResponse(command, userId) {
    try {
      // Get recent context for better responses
      const [medicines, appointments, tasks] = await Promise.all([
        Medicine.find({ userId, status: 'active' }).limit(5),
        Appointment.find({ userId, status: 'upcoming' }).limit(5),
        Task.find({ userId, status: 'pending' }).limit(5)
      ]);

      const context = `
        Current medications: ${medicines.map(m => `${m.name} at ${m.reminderTime}`).join(', ')}
        Upcoming appointments: ${appointments.map(a => `Dr. ${a.doctorName} on ${a.date.toLocaleDateString()}`).join(', ')}
        Pending tasks: ${tasks.map(t => t.title).join(', ')}
      `;

      const response = await this.openai.createChatCompletion({
        model: "gpt-3.5-turbo",
        messages: [
          { 
            role: "system", 
            content: `You are a warm, caring voice assistant for an elderly person. Speak clearly, use simple language, and be encouraging. Context about the user: ${context}` 
          },
          { role: "user", content: command }
        ],
        temperature: 0.7,
        max_tokens: 200
      });

      return {
        text: response.data.choices[0].message.content,
        action: null
      };
    } catch (error) {
      console.error('OpenAI error:', error);
      return {
        text: "I'm here to help. You can ask me about your medicines, appointments, tasks, or I can help you add new ones.",
        action: null
      };
    }
  }
}

module.exports = new VoiceAssistantService();
