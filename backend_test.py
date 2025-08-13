import requests
import sys
import json
import time
from datetime import datetime
import websocket
import threading

class RoleplayChatTester:
    def __init__(self, base_url="https://rp-comms.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.ws_url = base_url.replace('https://', 'wss://').replace('http://', 'ws://')
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user = None
        self.ws_messages = []
        self.ws_connected = False

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")
        return success

    def test_health_check(self):
        """Test GET /api/ health check"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else {}
            return self.log_test(
                "Health Check", 
                success, 
                f"- Status: {response.status_code}, Response: {data}"
            )
        except Exception as e:
            return self.log_test("Health Check", False, f"- Error: {str(e)}")

    def test_create_user(self):
        """Test POST /api/users"""
        try:
            user_data = {
                "username": f"TestUser_{int(time.time())}",
                "role": "dev"
            }
            
            response = requests.post(f"{self.api_url}/users", json=user_data, timeout=10)
            success = response.status_code == 200
            
            if success:
                self.test_user = response.json()
                return self.log_test(
                    "Create User", 
                    True, 
                    f"- User ID: {self.test_user['id']}, Username: {self.test_user['username']}"
                )
            else:
                return self.log_test(
                    "Create User", 
                    False, 
                    f"- Status: {response.status_code}, Response: {response.text}"
                )
        except Exception as e:
            return self.log_test("Create User", False, f"- Error: {str(e)}")

    def test_get_user(self):
        """Test GET /api/users/{user_id}"""
        if not self.test_user:
            return self.log_test("Get User", False, "- No test user available")
        
        try:
            response = requests.get(f"{self.api_url}/users/{self.test_user['id']}", timeout=10)
            success = response.status_code == 200
            
            if success:
                user_data = response.json()
                return self.log_test(
                    "Get User", 
                    True, 
                    f"- Retrieved user: {user_data['username']}, Role: {user_data['role']}"
                )
            else:
                return self.log_test(
                    "Get User", 
                    False, 
                    f"- Status: {response.status_code}"
                )
        except Exception as e:
            return self.log_test("Get User", False, f"- Error: {str(e)}")

    def test_update_position(self):
        """Test PUT /api/users/{user_id}/position"""
        if not self.test_user:
            return self.log_test("Update Position", False, "- No test user available")
        
        try:
            position_data = {
                "x": 100.5,
                "y": 200.3,
                "z": 0.0
            }
            
            response = requests.put(
                f"{self.api_url}/users/{self.test_user['id']}/position", 
                json=position_data, 
                timeout=10
            )
            success = response.status_code == 200
            
            return self.log_test(
                "Update Position", 
                success, 
                f"- Status: {response.status_code}, Position: {position_data}"
            )
        except Exception as e:
            return self.log_test("Update Position", False, f"- Error: {str(e)}")

    def test_send_global_message(self):
        """Test POST /api/messages (global)"""
        if not self.test_user:
            return self.log_test("Send Global Message", False, "- No test user available")
        
        try:
            message_data = {
                "content": "Test global message from backend test",
                "message_type": "global",
                "x": 0.0,
                "y": 0.0,
                "z": 0.0
            }
            
            response = requests.post(
                f"{self.api_url}/messages?user_id={self.test_user['id']}", 
                json=message_data, 
                timeout=10
            )
            success = response.status_code == 200
            
            return self.log_test(
                "Send Global Message", 
                success, 
                f"- Status: {response.status_code}"
            )
        except Exception as e:
            return self.log_test("Send Global Message", False, f"- Error: {str(e)}")

    def test_send_local_message(self):
        """Test POST /api/messages (local)"""
        if not self.test_user:
            return self.log_test("Send Local Message", False, "- No test user available")
        
        try:
            message_data = {
                "content": "Test local message from backend test",
                "message_type": "local",
                "x": 100.5,
                "y": 200.3,
                "z": 0.0
            }
            
            response = requests.post(
                f"{self.api_url}/messages?user_id={self.test_user['id']}", 
                json=message_data, 
                timeout=10
            )
            success = response.status_code == 200
            
            return self.log_test(
                "Send Local Message", 
                success, 
                f"- Status: {response.status_code}"
            )
        except Exception as e:
            return self.log_test("Send Local Message", False, f"- Error: {str(e)}")

    def test_get_messages(self):
        """Test GET /api/messages"""
        try:
            response = requests.get(f"{self.api_url}/messages?limit=10", timeout=10)
            success = response.status_code == 200
            
            if success:
                messages = response.json()
                return self.log_test(
                    "Get Messages", 
                    True, 
                    f"- Retrieved {len(messages)} messages"
                )
            else:
                return self.log_test(
                    "Get Messages", 
                    False, 
                    f"- Status: {response.status_code}"
                )
        except Exception as e:
            return self.log_test("Get Messages", False, f"- Error: {str(e)}")

    def on_ws_message(self, ws, message):
        """WebSocket message handler"""
        try:
            data = json.loads(message)
            self.ws_messages.append(data)
            print(f"📨 WebSocket received: {data.get('content', 'Unknown message')}")
        except Exception as e:
            print(f"❌ WebSocket message parse error: {e}")

    def on_ws_error(self, ws, error):
        """WebSocket error handler"""
        print(f"❌ WebSocket error: {error}")

    def on_ws_close(self, ws, close_status_code, close_msg):
        """WebSocket close handler"""
        self.ws_connected = False
        print("🔌 WebSocket connection closed")

    def on_ws_open(self, ws):
        """WebSocket open handler"""
        self.ws_connected = True
        print("🔌 WebSocket connection opened")

    def test_websocket_connection(self):
        """Test WebSocket connection"""
        if not self.test_user:
            return self.log_test("WebSocket Connection", False, "- No test user available")
        
        try:
            ws_url = f"{self.ws_url}/ws/{self.test_user['id']}"
            print(f"🔌 Connecting to WebSocket: {ws_url}")
            
            ws = websocket.WebSocketApp(
                ws_url,
                on_message=self.on_ws_message,
                on_error=self.on_ws_error,
                on_close=self.on_ws_close,
                on_open=self.on_ws_open
            )
            
            # Run WebSocket in a separate thread
            ws_thread = threading.Thread(target=ws.run_forever)
            ws_thread.daemon = True
            ws_thread.start()
            
            # Wait for connection
            time.sleep(3)
            
            if self.ws_connected:
                # Send a test message to trigger WebSocket message
                message_data = {
                    "content": "WebSocket test message",
                    "message_type": "global",
                    "x": 0.0,
                    "y": 0.0,
                    "z": 0.0
                }
                
                requests.post(
                    f"{self.api_url}/messages?user_id={self.test_user['id']}", 
                    json=message_data, 
                    timeout=5
                )
                
                # Wait for WebSocket message
                time.sleep(2)
                ws.close()
                
                return self.log_test(
                    "WebSocket Connection", 
                    True, 
                    f"- Connected successfully, received {len(self.ws_messages)} messages"
                )
            else:
                return self.log_test("WebSocket Connection", False, "- Failed to connect")
                
        except Exception as e:
            return self.log_test("WebSocket Connection", False, f"- Error: {str(e)}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Roleplay Chat Backend Tests")
        print(f"🌐 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test API endpoints
        self.test_health_check()
        self.test_create_user()
        self.test_get_user()
        self.test_update_position()
        self.test_send_global_message()
        self.test_send_local_message()
        self.test_get_messages()
        
        # Test WebSocket
        self.test_websocket_connection()
        
        # Print summary
        print("=" * 60)
        print(f"📊 BACKEND TEST SUMMARY")
        print(f"✅ Tests Passed: {self.tests_passed}/{self.tests_run}")
        print(f"❌ Tests Failed: {self.tests_run - self.tests_passed}/{self.tests_run}")
        
        if self.tests_passed == self.tests_run:
            print("🎉 ALL BACKEND TESTS PASSED!")
            return True
        else:
            print("⚠️  SOME BACKEND TESTS FAILED!")
            return False

def main():
    tester = RoleplayChatTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())