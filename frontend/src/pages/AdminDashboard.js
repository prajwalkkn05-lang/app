import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Calendar, Plus, Edit, Trash2, LogOut, UserCircle, BarChart3, DollarSign, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({ total_events: 0, total_bookings: 0, total_revenue: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    category: 'Music',
    image_url: '',
    total_capacity: 100,
    ticket_types: [{ name: 'General', price: 50, available: 100 }]
  });

  useEffect(() => {
    fetchEvents();
    fetchStats();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${API}/events`);
      setEvents(response.data);
    } catch (error) {
      toast.error('Failed to fetch events');
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/admin/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Calculate total capacity from ticket types
      const totalCapacity = formData.ticket_types.reduce((sum, ticket) => sum + ticket.available, 0);
      const eventData = { ...formData, total_capacity: totalCapacity };

      if (editingEvent) {
        await axios.put(`${API}/events/${editingEvent.id}`, eventData);
        toast.success('Event updated successfully');
      } else {
        await axios.post(`${API}/events`, eventData);
        toast.success('Event created successfully');
      }
      
      setShowCreateModal(false);
      setEditingEvent(null);
      resetForm();
      fetchEvents();
      fetchStats();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save event');
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    
    try {
      await axios.delete(`${API}/events/${eventId}`);
      toast.success('Event deleted successfully');
      fetchEvents();
      fetchStats();
    } catch (error) {
      toast.error('Failed to delete event');
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormData({
      title: event.title,
      description: event.description,
      date: new Date(event.date).toISOString().slice(0, 16),
      location: event.location,
      category: event.category,
      image_url: event.image_url || '',
      total_capacity: event.total_capacity,
      ticket_types: event.ticket_types
    });
    setShowCreateModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      date: '',
      location: '',
      category: 'Music',
      image_url: '',
      total_capacity: 100,
      ticket_types: [{ name: 'General', price: 50, available: 100 }]
    });
  };

  const handleTicketTypeChange = (index, field, value) => {
    const newTicketTypes = [...formData.ticket_types];
    newTicketTypes[index][field] = field === 'price' || field === 'available' ? parseFloat(value) || 0 : value;
    setFormData({ ...formData, ticket_types: newTicketTypes });
  };

  const addTicketType = () => {
    setFormData({
      ...formData,
      ticket_types: [...formData.ticket_types, { name: '', price: 0, available: 0 }]
    });
  };

  const removeTicketType = (index) => {
    if (formData.ticket_types.length > 1) {
      const newTicketTypes = formData.ticket_types.filter((_, i) => i !== index);
      setFormData({ ...formData, ticket_types: newTicketTypes });
    }
  };

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass-effect sticky top-0 z-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-sm text-gray-600">Manage your events</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Button
              data-testid="profile-button"
              variant="ghost"
              onClick={() => navigate('/profile')}
              className="flex items-center space-x-2"
            >
              <UserCircle className="w-5 h-5" />
              <span>{user.name}</span>
            </Button>
            <Button
              data-testid="logout-button"
              variant="outline"
              onClick={onLogout}
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="glass-effect rounded-2xl p-6 hover-lift">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Events</p>
                <p data-testid="stat-total-events" className="text-3xl font-bold text-gray-900">{stats.total_events}</p>
              </div>
              <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-teal-600" />
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-2xl p-6 hover-lift">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Bookings</p>
                <p data-testid="stat-total-bookings" className="text-3xl font-bold text-gray-900">{stats.total_bookings}</p>
              </div>
              <div className="w-12 h-12 bg-cyan-100 rounded-xl flex items-center justify-center">
                <Ticket className="w-6 h-6 text-cyan-600" />
              </div>
            </div>
          </div>

          <div className="glass-effect rounded-2xl p-6 hover-lift">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
                <p data-testid="stat-total-revenue" className="text-3xl font-bold text-gray-900">${stats.total_revenue.toFixed(2)}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Create Event Button */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Manage Events</h2>
          <Dialog open={showCreateModal} onOpenChange={(open) => {
            setShowCreateModal(open);
            if (!open) {
              setEditingEvent(null);
              resetForm();
            }
          }}>
            <DialogTrigger asChild>
              <Button
                data-testid="create-event-button"
                className="bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700"
              >
                <Plus className="w-5 h-5 mr-2" />
                Create Event
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingEvent ? 'Edit Event' : 'Create New Event'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="title">Event Title</Label>
                  <Input
                    data-testid="event-title-input"
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    data-testid="event-description-input"
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="date">Date & Time</Label>
                    <Input
                      data-testid="event-date-input"
                      id="date"
                      type="datetime-local"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="category">Category</Label>
                    <select
                      data-testid="event-category-select"
                      id="category"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full input-field"
                    >
                      <option>Music</option>
                      <option>Sports</option>
                      <option>Technology</option>
                      <option>Arts</option>
                      <option>Business</option>
                      <option>Education</option>
                      <option>Food</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    data-testid="event-location-input"
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="image_url">Image URL (optional)</Label>
                  <Input
                    data-testid="event-image-input"
                    id="image_url"
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Ticket Types</Label>
                    <Button
                      data-testid="add-ticket-type-button"
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addTicketType}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Type
                    </Button>
                  </div>
                  {formData.ticket_types.map((ticket, index) => (
                    <div key={index} className="flex space-x-2 mb-2">
                      <Input
                        data-testid={`ticket-name-${index}`}
                        placeholder="Name"
                        value={ticket.name}
                        onChange={(e) => handleTicketTypeChange(index, 'name', e.target.value)}
                        required
                      />
                      <Input
                        data-testid={`ticket-price-${index}`}
                        type="number"
                        placeholder="Price"
                        value={ticket.price}
                        onChange={(e) => handleTicketTypeChange(index, 'price', e.target.value)}
                        required
                      />
                      <Input
                        data-testid={`ticket-available-${index}`}
                        type="number"
                        placeholder="Available"
                        value={ticket.available}
                        onChange={(e) => handleTicketTypeChange(index, 'available', e.target.value)}
                        required
                      />
                      {formData.ticket_types.length > 1 && (
                        <Button
                          data-testid={`remove-ticket-${index}`}
                          type="button"
                          variant="destructive"
                          size="icon"
                          onClick={() => removeTicketType(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <Button
                  data-testid="save-event-button"
                  type="submit"
                  className="w-full bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700"
                >
                  {editingEvent ? 'Update Event' : 'Create Event'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Events List */}
        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="glass-effect rounded-2xl p-12 text-center">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No events yet. Create your first event!</p>
            </div>
          ) : (
            events.map((event) => (
              <div key={event.id} data-testid={`event-item-${event.id}`} className="glass-effect rounded-2xl p-6 hover-lift">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{event.title}</h3>
                      <span className="category-badge">{event.category}</span>
                    </div>
                    <p className="text-gray-600 mb-3">{event.description}</p>
                    <div className="flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {new Date(event.date).toLocaleString()}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {event.location}
                      </div>
                      <div>
                        <span className="font-medium text-teal-600">
                          {event.available_capacity} / {event.total_capacity}
                        </span>
                        {' '}tickets available
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      data-testid={`edit-event-${event.id}`}
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(event)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      data-testid={`delete-event-${event.id}`}
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDelete(event.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;