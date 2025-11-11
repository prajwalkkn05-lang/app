import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, User, Shield, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ProfilePage = ({ user, onLogout }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen gradient-bg">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <Button
          data-testid="back-button"
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="glass-effect rounded-2xl p-8 shadow-xl fade-in">
          <div className="text-center mb-8">
            <div className="w-24 h-24 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{user.name}</h1>
            <p className="text-gray-600">{user.email}</p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center space-x-4 p-4 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-teal-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Email Address</p>
                <p data-testid="user-email" className="font-semibold text-gray-900">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4 p-4 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-cyan-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Account Type</p>
                <p data-testid="user-role" className="font-semibold text-gray-900 capitalize">{user.role}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4 p-4 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Member Since</p>
                <p data-testid="user-created" className="font-semibold text-gray-900">
                  {new Date(user.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-200">
            <Button
              data-testid="logout-button"
              onClick={() => {
                onLogout();
                navigate('/');
              }}
              variant="outline"
              className="w-full border-red-200 text-red-600 hover:bg-red-50"
            >
              Logout
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;