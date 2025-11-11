import requests
import sys
import json
from datetime import datetime, timedelta

class EventManagementAPITester:
    def __init__(self, base_url="https://eventhub-48.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.user_token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            status = "✅ PASS"
        else:
            status = "❌ FAIL"
        
        result = f"{status} - {name}"
        if details:
            result += f" | {details}"
        
        print(result)
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })
        return success

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                try:
                    error_data = response.json()
                    details += f" | Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f" | Response: {response.text[:100]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.text else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        user_data = {
            "email": f"testuser_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "name": "Test User",
            "role": "user"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=user_data
        )
        
        if success and 'access_token' in response:
            self.user_token = response['access_token']
            return True, user_data['email']
        return False, None

    def test_admin_registration(self):
        """Test admin registration"""
        admin_data = {
            "email": f"testadmin_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "AdminPass123!",
            "name": "Test Admin",
            "role": "admin"
        }
        
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "auth/register",
            200,
            data=admin_data
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            return True, admin_data['email']
        return False, None

    def test_user_login(self, email, password="TestPass123!"):
        """Test user login"""
        login_data = {
            "email": email,
            "password": password
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.user_token = response['access_token']
            return True
        return False

    def test_get_current_user(self):
        """Test get current user endpoint"""
        if not self.user_token:
            self.log_test("Get Current User", False, "No user token available")
            return False
            
        headers = {'Authorization': f'Bearer {self.user_token}'}
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200,
            headers=headers
        )
        return success

    def test_create_event(self):
        """Test event creation (admin only)"""
        if not self.admin_token:
            self.log_test("Create Event", False, "No admin token available")
            return False, None
            
        event_data = {
            "title": "Test Music Concert",
            "description": "A fantastic music concert for testing purposes",
            "date": (datetime.now() + timedelta(days=30)).isoformat(),
            "location": "Test Venue, Test City",
            "category": "Music",
            "image_url": "https://example.com/concert.jpg",
            "total_capacity": 200,
            "ticket_types": [
                {"name": "General", "price": 50.0, "available": 150},
                {"name": "VIP", "price": 100.0, "available": 50}
            ]
        }
        
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Create Event",
            "POST",
            "events",
            200,
            data=event_data,
            headers=headers
        )
        
        if success and 'id' in response:
            return True, response['id']
        return False, None

    def test_get_events(self):
        """Test getting all events"""
        success, response = self.run_test(
            "Get All Events",
            "GET",
            "events",
            200
        )
        return success

    def test_get_event_by_id(self, event_id):
        """Test getting specific event"""
        if not event_id:
            self.log_test("Get Event by ID", False, "No event ID available")
            return False
            
        success, response = self.run_test(
            "Get Event by ID",
            "GET",
            f"events/{event_id}",
            200
        )
        return success

    def test_ai_search(self):
        """Test AI-powered search"""
        search_data = {
            "query": "music concerts"
        }
        
        success, response = self.run_test(
            "AI Search Events",
            "POST",
            "events/search/ai",
            200,
            data=search_data
        )
        return success

    def test_create_booking(self, event_id):
        """Test booking creation"""
        if not self.user_token or not event_id:
            self.log_test("Create Booking", False, "Missing user token or event ID")
            return False, None
            
        booking_data = {
            "event_id": event_id,
            "ticket_type": "General",
            "quantity": 2
        }
        
        headers = {'Authorization': f'Bearer {self.user_token}'}
        success, response = self.run_test(
            "Create Booking",
            "POST",
            "bookings",
            200,
            data=booking_data,
            headers=headers
        )
        
        if success and 'id' in response:
            return True, response['id']
        return False, None

    def test_get_user_bookings(self):
        """Test getting user bookings"""
        if not self.user_token:
            self.log_test("Get User Bookings", False, "No user token available")
            return False
            
        headers = {'Authorization': f'Bearer {self.user_token}'}
        success, response = self.run_test(
            "Get User Bookings",
            "GET",
            "bookings",
            200,
            headers=headers
        )
        return success

    def test_process_payment(self, booking_id):
        """Test payment processing"""
        if not self.user_token or not booking_id:
            self.log_test("Process Payment", False, "Missing user token or booking ID")
            return False
            
        headers = {'Authorization': f'Bearer {self.user_token}'}
        success, response = self.run_test(
            "Process Payment",
            "POST",
            f"payments/process?booking_id={booking_id}",
            200,
            headers=headers
        )
        return success

    def test_admin_stats(self):
        """Test admin statistics"""
        if not self.admin_token:
            self.log_test("Get Admin Stats", False, "No admin token available")
            return False
            
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Get Admin Stats",
            "GET",
            "admin/stats",
            200,
            headers=headers
        )
        return success

    def test_update_event(self, event_id):
        """Test event update"""
        if not self.admin_token or not event_id:
            self.log_test("Update Event", False, "Missing admin token or event ID")
            return False
            
        update_data = {
            "title": "Updated Test Concert",
            "description": "Updated description for testing",
            "date": (datetime.now() + timedelta(days=35)).isoformat(),
            "location": "Updated Venue, Test City",
            "category": "Music",
            "image_url": "https://example.com/updated-concert.jpg",
            "total_capacity": 250,
            "ticket_types": [
                {"name": "General", "price": 55.0, "available": 200},
                {"name": "VIP", "price": 110.0, "available": 50}
            ]
        }
        
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Update Event",
            "PUT",
            f"events/{event_id}",
            200,
            data=update_data,
            headers=headers
        )
        return success

    def test_delete_event(self, event_id):
        """Test event deletion"""
        if not self.admin_token or not event_id:
            self.log_test("Delete Event", False, "Missing admin token or event ID")
            return False
            
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        success, response = self.run_test(
            "Delete Event",
            "DELETE",
            f"events/{event_id}",
            200,
            headers=headers
        )
        return success

def main():
    print("🚀 Starting Event Management API Tests")
    print("=" * 50)
    
    tester = EventManagementAPITester()
    
    # Test user registration and login
    user_success, user_email = tester.test_user_registration()
    if not user_success:
        print("❌ User registration failed, stopping tests")
        return 1
    
    # Test admin registration
    admin_success, admin_email = tester.test_admin_registration()
    if not admin_success:
        print("❌ Admin registration failed, continuing with limited tests")
    
    # Test authentication endpoints
    tester.test_get_current_user()
    
    # Test event management
    event_created, event_id = tester.test_create_event()
    tester.test_get_events()
    
    if event_id:
        tester.test_get_event_by_id(event_id)
        tester.test_update_event(event_id)
    
    # Test AI search
    tester.test_ai_search()
    
    # Test booking flow
    booking_created, booking_id = tester.test_create_booking(event_id)
    tester.test_get_user_bookings()
    
    if booking_id:
        tester.test_process_payment(booking_id)
    
    # Test admin features
    tester.test_admin_stats()
    
    # Clean up - delete test event
    if event_id:
        tester.test_delete_event(event_id)
    
    # Print summary
    print("\n" + "=" * 50)
    print(f"📊 Test Summary: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())