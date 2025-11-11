import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Calendar, MapPin, Search, Sparkles, LogIn, UserCircle, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LandingPage = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${API}/events`);
      setEvents(response.data);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const response = await axios.post(`${API}/events/search/ai`, {
        query: searchQuery
      });
      setEvents(response.data.events);
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = (eventId) => {
    if (user) {
      navigate(`/events/${eventId}`);
    } else {
      navigate('/auth');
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
            <h1 className="text-2xl font-bold text-gray-900">EventHub</h1>
          </div>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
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
                  data-testid="dashboard-button"
                  onClick={() => navigate(user.role === 'admin' ? '/admin' : '/dashboard')}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  Dashboard
                </Button>
                <Button
                  data-testid="logout-button"
                  variant="outline"
                  onClick={onLogout}
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <Button
                data-testid="login-button"
                onClick={() => navigate('/auth')}
                className="bg-gradient-to-r from-teal-500 to-cyan-600 text-white hover:from-teal-600 hover:to-cyan-700"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Login
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center fade-in">
          <h2 className="text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
            Discover Amazing Events
          </h2>
          <p className="text-lg text-gray-600 mb-12 max-w-2xl mx-auto">
            Find and register for events that inspire you. Powered by AI for smarter search.
          </p>

          {/* AI Search Bar */}
          <form onSubmit={handleSearch} className="max-w-3xl mx-auto">
            <div className="glass-effect rounded-2xl p-3 flex items-center space-x-3 shadow-xl">
              <Sparkles className="w-6 h-6 text-teal-600 ml-3" />
              <Input
                data-testid="search-input"
                type="text"
                placeholder="Try 'music concerts this month' or 'tech workshops near me'"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 border-0 bg-transparent focus:ring-0 text-base"
              />
              <Button
                data-testid="search-button"
                type="submit"
                disabled={loading}
                className="bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 px-8"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Search className="w-5 h-5 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* Events Grid */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <h3 className="text-3xl font-bold text-gray-900 mb-8">Upcoming Events</h3>
        
        {events.length === 0 ? (
          <div className="text-center py-20">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No events found. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <div
                key={event.id}
                data-testid={`event-card-${event.id}`}
                className="event-card cursor-pointer"
                onClick={() => handleEventClick(event.id)}
              >
                {event.image_url && (
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <span className="category-badge">{event.category}</span>
                    <span className="text-sm text-gray-500">
                      {event.available_capacity} / {event.total_capacity} left
                    </span>
                  </div>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h4>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{event.description}</p>
                  <div className="flex items-center text-sm text-gray-500 space-x-4">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      {new Date(event.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      {event.location}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default LandingPage;