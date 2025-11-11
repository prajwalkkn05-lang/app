import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Calendar, MapPin, Clock, Users, ArrowLeft, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const EventDetails = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedTicketType, setSelectedTicketType] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [bookingId, setBookingId] = useState(null);

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    try {
      const response = await axios.get(`${API}/events/${id}`);
      setEvent(response.data);
      if (response.data.ticket_types.length > 0) {
        setSelectedTicketType(response.data.ticket_types[0].name);
      }
    } catch (error) {
      toast.error('Failed to load event');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/bookings`, {
        event_id: id,
        ticket_type: selectedTicketType,
        quantity: parseInt(quantity)
      });
      
      setBookingId(response.data.id);
      setShowBookingModal(false);
      setShowPaymentModal(true);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Booking failed');
    }
  };

  const handlePayment = async () => {
    try {
      await axios.post(`${API}/payments/process?booking_id=${bookingId}`);
      toast.success('Payment successful! Booking confirmed.');
      setShowPaymentModal(false);
      navigate('/bookings');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Payment failed');
    }
  };

  const getSelectedTicket = () => {
    return event?.ticket_types.find(t => t.name === selectedTicketType);
  };

  const getTotalAmount = () => {
    const ticket = getSelectedTicket();
    return ticket ? ticket.price * quantity : 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!event) return null;

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <Button
          data-testid="back-button"
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="glass-effect rounded-2xl overflow-hidden shadow-xl fade-in">
          {event.image_url && (
            <img
              src={event.image_url}
              alt={event.title}
              className="w-full h-96 object-cover"
            />
          )}

          <div className="p-8">
            <div className="flex items-start justify-between mb-6">
              <div>
                <span className="category-badge mb-3 inline-block">{event.category}</span>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">{event.title}</h1>
              </div>
              <Button
                data-testid="book-now-button"
                onClick={() => setShowBookingModal(true)}
                disabled={event.available_capacity === 0}
                className="bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 text-lg px-8 py-6"
              >
                {event.available_capacity === 0 ? 'Sold Out' : 'Book Now'}
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 pb-8 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-teal-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(event.date).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-cyan-100 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-cyan-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Time</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Location</p>
                  <p className="font-semibold text-gray-900">{event.location}</p>
                </div>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Event</h2>
              <p className="text-gray-700 leading-relaxed">{event.description}</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Ticket Options</h2>
              <div className="space-y-4">
                {event.ticket_types.map((ticket) => (
                  <div
                    key={ticket.name}
                    data-testid={`ticket-option-${ticket.name}`}
                    className="glass-effect rounded-xl p-6 flex items-center justify-between hover-lift"
                  >
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{ticket.name}</h3>
                      <p className="text-sm text-gray-600">{ticket.available} tickets available</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-teal-600">${ticket.price}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex items-center space-x-3 text-gray-600">
              <Users className="w-5 h-5" />
              <span>
                <span className="font-semibold text-teal-600">{event.available_capacity}</span>
                {' '}tickets remaining out of {event.total_capacity}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <Dialog open={showBookingModal} onOpenChange={setShowBookingModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book Your Tickets</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleBooking} className="space-y-4">
            <div>
              <Label htmlFor="ticketType">Ticket Type</Label>
              <select
                data-testid="ticket-type-select"
                id="ticketType"
                value={selectedTicketType}
                onChange={(e) => setSelectedTicketType(e.target.value)}
                className="w-full input-field mt-1"
              >
                {event.ticket_types.map((ticket) => (
                  <option key={ticket.name} value={ticket.name}>
                    {ticket.name} - ${ticket.price}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <input
                data-testid="quantity-input"
                id="quantity"
                type="number"
                min="1"
                max={getSelectedTicket()?.available || 1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full input-field mt-1"
              />
            </div>

            <div className="pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <span className="text-lg font-semibold">Total Amount:</span>
                <span data-testid="total-amount" className="text-2xl font-bold text-teal-600">
                  ${getTotalAmount().toFixed(2)}
                </span>
              </div>
              <Button
                data-testid="proceed-booking-button"
                type="submit"
                className="w-full bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700"
              >
                Proceed to Payment
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-6">
              <p className="text-sm text-gray-600 mb-2">Booking Summary</p>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-700">Event:</span>
                  <span className="font-semibold">{event.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Ticket Type:</span>
                  <span className="font-semibold">{selectedTicketType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-700">Quantity:</span>
                  <span className="font-semibold">{quantity}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-gray-200">
                  <span className="text-lg font-semibold">Total:</span>
                  <span data-testid="payment-total" className="text-2xl font-bold text-teal-600">
                    ${getTotalAmount().toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <p className="text-sm text-yellow-800">
                <strong>Demo Mode:</strong> This is a mock payment system. Click "Complete Payment" to simulate a successful transaction.
              </p>
            </div>

            <Button
              data-testid="complete-payment-button"
              onClick={handlePayment}
              className="w-full bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700"
            >
              <CreditCard className="w-5 h-5 mr-2" />
              Complete Payment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EventDetails;