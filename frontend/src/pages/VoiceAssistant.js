import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { MicIcon, SendIcon, VolumeXIcon, XIcon } from 'lucide-react';
import { VoiceAssistantAPI } from '../services/api.service';

const VoiceAssistant = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = 'en-US';
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.onresult = (event) => {
        const transcript = Array.from(event.results).map((result) => result[0].transcript).join('');
        if (event.results[0].isFinal) {
          setInput(transcript);
          handleSendMessage(transcript);
        }
      };
      recognitionRef.current.onerror = () => { setIsListening(false); toast.error('Speech recognition error. Please try again.'); };
      recognitionRef.current.onend = () => setIsListening(false);
    }
    return () => { recognitionRef.current?.abort(); window.speechSynthesis?.cancel(); };
  }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const toggleListening = () => {
    if (!recognitionRef.current) return toast.error('Speech recognition is not supported in your browser');
    if (isListening) { recognitionRef.current.stop(); setIsListening(false); }
    else { recognitionRef.current.start(); setIsListening(true); toast.success('Listening... Speak now'); }
  };

  const speakText = (text) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US'; utterance.rate = 0.9; utterance.pitch = 1; utterance.volume = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleAction = (action) => {
    if (!action) return;
    if (action.type === 'call_contact') {
      const contact = action.data;
      if (window.confirm(`Call ${contact.name} at ${contact.phoneNumber}?`)) window.location.href = `tel:${contact.phoneNumber}`;
    }
    if (action.type === 'emergency_alert') toast.success('Emergency alert sent to your contacts');
    if (action.type === 'medicine_added') toast.success('Medicine added successfully');
    if (action.type === 'appointment_added') toast.success('Appointment added successfully');
    if (action.type === 'task_added') toast.success('Task added successfully');
  };

  const handleSendMessage = async (text) => {
    const messageText = text || input;
    if (!messageText.trim()) return;
    setMessages((prev) => [...prev, { text: messageText, sender: 'user', timestamp: new Date() }]);
    setInput(''); setIsProcessing(true);
    try {
      const response = await VoiceAssistantAPI.process(messageText);
      if (response.data.success) {
        const assistantMessage = { text: response.data.response.text, sender: 'assistant', timestamp: new Date(), action: response.data.response.action };
        setMessages((prev) => [...prev, assistantMessage]);
        speakText(response.data.response.text);
        handleAction(response.data.response.action);
      }
    } catch (error) {
      setMessages((prev) => [...prev, { text: "I'm sorry, I couldn't process your request. Please try again.", sender: 'assistant', timestamp: new Date() }]);
      toast.error('Error processing command');
    } finally { setIsProcessing(false); }
  };

  return <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col">
    <div className="flex items-center justify-between mb-4"><div><h1 className="text-3xl font-bold text-gray-900">AI Voice Assistant</h1><p className="text-lg text-gray-600">Ask me about your medicines, appointments, or tasks</p></div><button onClick={() => setMessages([])} className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"><XIcon className="w-6 h-6" /></button></div>
    <div className="flex-1 overflow-y-auto bg-white rounded-xl shadow-lg p-6">{messages.length === 0 ? <div className="flex flex-col items-center justify-center h-full text-gray-400"><div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mb-4"><MicIcon className="w-12 h-12 text-primary-600" /></div><p className="text-xl">How can I help you today?</p><div className="mt-4 space-y-2 text-lg"><p className="bg-gray-50 px-4 py-2 rounded-lg">Show my medicines</p><p className="bg-gray-50 px-4 py-2 rounded-lg">Add appointment with Dr. Sharma tomorrow at 10 AM</p><p className="bg-gray-50 px-4 py-2 rounded-lg">Add task morning walk at 6 AM</p></div></div> : <div className="space-y-4">{messages.map((message, index) => <div key={index} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] p-4 rounded-xl ${message.sender === 'user' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'}`}><p className="text-lg">{message.text}</p><p className="text-xs mt-1 opacity-70">{message.timestamp.toLocaleTimeString()}</p></div></div>)}<div ref={messagesEndRef} /></div>}</div>
    <div className="mt-4 flex items-center space-x-4 bg-white rounded-xl shadow-lg p-4"><button onClick={toggleListening} className={`p-4 rounded-full ${isListening ? 'bg-red-600 text-white animate-pulse' : 'bg-primary-600 text-white hover:bg-primary-700'}`}><MicIcon className="w-6 h-6" /></button><input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Type or speak your command..." className="flex-1 input-large" disabled={isProcessing}/><button onClick={() => handleSendMessage()} disabled={isProcessing || !input.trim()} className="p-4 bg-primary-600 text-white rounded-full hover:bg-primary-700 disabled:opacity-50"><SendIcon className="w-6 h-6" /></button>{isSpeaking && <button onClick={() => { window.speechSynthesis.cancel(); setIsSpeaking(false); }} className="p-4 bg-yellow-600 text-white rounded-full"><VolumeXIcon className="w-6 h-6" /></button>}</div>
    <div className="mt-2 text-center text-gray-500">{isListening && <span className="text-red-600 font-semibold">Listening...</span>}{isProcessing && <span className="text-primary-600 font-semibold">Processing...</span>}{isSpeaking && <span className="text-yellow-600 font-semibold"> Speaking...</span>}</div>
  </div>;
};
export default VoiceAssistant;
