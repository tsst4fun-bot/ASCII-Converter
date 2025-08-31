#!/usr/bin/env python3
"""
Comprehensive Backend API Tests for ASCII Converter
Tests all endpoints, conversion logic, and MongoDB integration
"""

import requests
import json
import time
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = "https://codeconverter.preview.emergentagent.com/api"

class ASCIIConverterTester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.test_results = []
        
    def log_test(self, test_name, success, details=""):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        self.test_results.append({
            'test': test_name,
            'status': status,
            'success': success,
            'details': details,
            'timestamp': datetime.now().isoformat()
        })
        print(f"{status}: {test_name}")
        if details:
            print(f"   Details: {details}")
    
    def test_settings_endpoints(self):
        """Test Settings API endpoints"""
        print("\n=== Testing Settings Endpoints ===")
        
        # Test GET /api/settings (should return default settings if none exist)
        try:
            response = self.session.get(f"{self.base_url}/settings")
            if response.status_code == 200:
                settings = response.json()
                if 'ascii_mode' in settings and settings['ascii_mode'] in ['standard', 'extended']:
                    self.log_test("GET /api/settings - Default settings", True, 
                                f"Got settings: {settings}")
                else:
                    self.log_test("GET /api/settings - Default settings", False, 
                                f"Invalid settings format: {settings}")
            else:
                self.log_test("GET /api/settings - Default settings", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("GET /api/settings - Default settings", False, f"Exception: {str(e)}")
        
        # Test PUT /api/settings - Update to extended mode
        try:
            update_data = {"ascii_mode": "extended"}
            response = self.session.put(f"{self.base_url}/settings", 
                                      json=update_data)
            if response.status_code == 200:
                result = response.json()
                if 'message' in result:
                    self.log_test("PUT /api/settings - Update to extended", True, 
                                f"Updated successfully: {result}")
                else:
                    self.log_test("PUT /api/settings - Update to extended", False, 
                                f"Unexpected response: {result}")
            else:
                self.log_test("PUT /api/settings - Update to extended", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("PUT /api/settings - Update to extended", False, f"Exception: {str(e)}")
        
        # Verify settings were updated
        try:
            response = self.session.get(f"{self.base_url}/settings")
            if response.status_code == 200:
                settings = response.json()
                if settings.get('ascii_mode') == 'extended':
                    self.log_test("GET /api/settings - Verify update", True, 
                                f"Settings updated correctly: {settings}")
                else:
                    self.log_test("GET /api/settings - Verify update", False, 
                                f"Settings not updated: {settings}")
            else:
                self.log_test("GET /api/settings - Verify update", False, 
                            f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/settings - Verify update", False, f"Exception: {str(e)}")
        
        # Test PUT /api/settings - Update back to standard mode
        try:
            update_data = {"ascii_mode": "standard"}
            response = self.session.put(f"{self.base_url}/settings", 
                                      json=update_data)
            if response.status_code == 200:
                self.log_test("PUT /api/settings - Update to standard", True, 
                            "Updated back to standard mode")
            else:
                self.log_test("PUT /api/settings - Update to standard", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("PUT /api/settings - Update to standard", False, f"Exception: {str(e)}")
    
    def test_operations_crud(self):
        """Test Operations CRUD endpoints"""
        print("\n=== Testing Operations CRUD Endpoints ===")
        
        # Clear all operations first
        try:
            response = self.session.delete(f"{self.base_url}/operations")
            self.log_test("DELETE /api/operations - Clear all", True, 
                        f"Cleared operations: {response.json()}")
        except Exception as e:
            self.log_test("DELETE /api/operations - Clear all", False, f"Exception: {str(e)}")
        
        # Test POST /api/operations - Create text-to-ascii operation
        operation_id = None
        try:
            operation_data = {
                "input": "Hello World!",
                "output": "72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100, 33",
                "type": "text-to-ascii",
                "custom_name": "Test Hello World",
                "ascii_mode": "standard"
            }
            response = self.session.post(f"{self.base_url}/operations", 
                                       json=operation_data)
            if response.status_code == 200:
                operation = response.json()
                operation_id = operation.get('id')
                if operation_id and operation.get('input') == "Hello World!":
                    self.log_test("POST /api/operations - Create text-to-ascii", True, 
                                f"Created operation with ID: {operation_id}")
                else:
                    self.log_test("POST /api/operations - Create text-to-ascii", False, 
                                f"Invalid operation data: {operation}")
            else:
                self.log_test("POST /api/operations - Create text-to-ascii", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("POST /api/operations - Create text-to-ascii", False, f"Exception: {str(e)}")
        
        # Test POST /api/operations - Create ascii-to-text operation
        operation_id_2 = None
        try:
            operation_data = {
                "input": "65, 83, 67, 73, 73",
                "output": "ASCII",
                "type": "ascii-to-text",
                "custom_name": "Test ASCII Text",
                "ascii_mode": "standard"
            }
            response = self.session.post(f"{self.base_url}/operations", 
                                       json=operation_data)
            if response.status_code == 200:
                operation = response.json()
                operation_id_2 = operation.get('id')
                if operation_id_2:
                    self.log_test("POST /api/operations - Create ascii-to-text", True, 
                                f"Created operation with ID: {operation_id_2}")
                else:
                    self.log_test("POST /api/operations - Create ascii-to-text", False, 
                                f"No ID returned: {operation}")
            else:
                self.log_test("POST /api/operations - Create ascii-to-text", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("POST /api/operations - Create ascii-to-text", False, f"Exception: {str(e)}")
        
        # Test GET /api/operations - Get all operations
        try:
            response = self.session.get(f"{self.base_url}/operations")
            if response.status_code == 200:
                operations = response.json()
                if isinstance(operations, list) and len(operations) >= 2:
                    self.log_test("GET /api/operations - Get all", True, 
                                f"Retrieved {len(operations)} operations")
                else:
                    self.log_test("GET /api/operations - Get all", False, 
                                f"Expected list with 2+ operations, got: {operations}")
            else:
                self.log_test("GET /api/operations - Get all", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("GET /api/operations - Get all", False, f"Exception: {str(e)}")
        
        # Test GET /api/operations with pagination
        try:
            response = self.session.get(f"{self.base_url}/operations?limit=1&skip=0")
            if response.status_code == 200:
                operations = response.json()
                if isinstance(operations, list) and len(operations) == 1:
                    self.log_test("GET /api/operations - Pagination", True, 
                                f"Pagination works: got {len(operations)} operation")
                else:
                    self.log_test("GET /api/operations - Pagination", False, 
                                f"Expected 1 operation, got: {len(operations) if isinstance(operations, list) else 'not a list'}")
            else:
                self.log_test("GET /api/operations - Pagination", False, 
                            f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/operations - Pagination", False, f"Exception: {str(e)}")
        
        # Test GET /api/operations/{id} - Get specific operation
        if operation_id:
            try:
                response = self.session.get(f"{self.base_url}/operations/{operation_id}")
                if response.status_code == 200:
                    operation = response.json()
                    if operation.get('id') == operation_id:
                        self.log_test("GET /api/operations/{id} - Get specific", True, 
                                    f"Retrieved operation: {operation.get('custom_name')}")
                    else:
                        self.log_test("GET /api/operations/{id} - Get specific", False, 
                                    f"ID mismatch: expected {operation_id}, got {operation.get('id')}")
                else:
                    self.log_test("GET /api/operations/{id} - Get specific", False, 
                                f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_test("GET /api/operations/{id} - Get specific", False, f"Exception: {str(e)}")
        
        # Test PUT /api/operations/{id} - Update operation
        if operation_id:
            try:
                update_data = {
                    "input": "Hi There!",
                    "custom_name": "Updated Hello"
                }
                response = self.session.put(f"{self.base_url}/operations/{operation_id}", 
                                          json=update_data)
                if response.status_code == 200:
                    updated_operation = response.json()
                    if (updated_operation.get('input') == "Hi There!" and 
                        updated_operation.get('custom_name') == "Updated Hello"):
                        self.log_test("PUT /api/operations/{id} - Update operation", True, 
                                    f"Updated operation successfully. New output: {updated_operation.get('output')}")
                    else:
                        self.log_test("PUT /api/operations/{id} - Update operation", False, 
                                    f"Update failed: {updated_operation}")
                else:
                    self.log_test("PUT /api/operations/{id} - Update operation", False, 
                                f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_test("PUT /api/operations/{id} - Update operation", False, f"Exception: {str(e)}")
        
        # Test GET /api/operations/recent/{count}
        try:
            response = self.session.get(f"{self.base_url}/operations/recent/5")
            if response.status_code == 200:
                recent_ops = response.json()
                if isinstance(recent_ops, list):
                    self.log_test("GET /api/operations/recent/{count}", True, 
                                f"Retrieved {len(recent_ops)} recent operations")
                else:
                    self.log_test("GET /api/operations/recent/{count}", False, 
                                f"Expected list, got: {type(recent_ops)}")
            else:
                self.log_test("GET /api/operations/recent/{count}", False, 
                            f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("GET /api/operations/recent/{count}", False, f"Exception: {str(e)}")
        
        # Test DELETE /api/operations/{id} - Delete specific operation
        if operation_id_2:
            try:
                response = self.session.delete(f"{self.base_url}/operations/{operation_id_2}")
                if response.status_code == 200:
                    result = response.json()
                    if 'message' in result:
                        self.log_test("DELETE /api/operations/{id} - Delete specific", True, 
                                    f"Deleted operation: {result}")
                    else:
                        self.log_test("DELETE /api/operations/{id} - Delete specific", False, 
                                    f"Unexpected response: {result}")
                else:
                    self.log_test("DELETE /api/operations/{id} - Delete specific", False, 
                                f"Status: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_test("DELETE /api/operations/{id} - Delete specific", False, f"Exception: {str(e)}")
        
        # Test DELETE non-existent operation
        try:
            response = self.session.delete(f"{self.base_url}/operations/non-existent-id")
            if response.status_code == 404:
                self.log_test("DELETE /api/operations/{id} - Non-existent", True, 
                            "Correctly returned 404 for non-existent operation")
            else:
                self.log_test("DELETE /api/operations/{id} - Non-existent", False, 
                            f"Expected 404, got: {response.status_code}")
        except Exception as e:
            self.log_test("DELETE /api/operations/{id} - Non-existent", False, f"Exception: {str(e)}")
    
    def test_conversion_logic(self):
        """Test conversion logic in PUT endpoint with different ASCII modes"""
        print("\n=== Testing Conversion Logic ===")
        
        # Set to standard mode first
        try:
            self.session.put(f"{self.base_url}/settings", json={"ascii_mode": "standard"})
        except:
            pass
        
        # Create a text-to-ascii operation for testing
        operation_id = None
        try:
            operation_data = {
                "input": "Test",
                "output": "84, 101, 115, 116",
                "type": "text-to-ascii",
                "custom_name": "Conversion Test",
                "ascii_mode": "standard"
            }
            response = self.session.post(f"{self.base_url}/operations", json=operation_data)
            if response.status_code == 200:
                operation_id = response.json().get('id')
        except:
            pass
        
        if not operation_id:
            self.log_test("Conversion Logic Setup", False, "Could not create test operation")
            return
        
        # Test text-to-ascii conversion with standard ASCII
        try:
            update_data = {"input": "ABC"}
            response = self.session.put(f"{self.base_url}/operations/{operation_id}", 
                                      json=update_data)
            if response.status_code == 200:
                result = response.json()
                expected_output = "65, 66, 67"  # ASCII values for A, B, C
                if result.get('output') == expected_output:
                    self.log_test("Text-to-ASCII Standard Mode", True, 
                                f"Correct conversion: ABC -> {result.get('output')}")
                else:
                    self.log_test("Text-to-ASCII Standard Mode", False, 
                                f"Expected '{expected_output}', got '{result.get('output')}'")
            else:
                self.log_test("Text-to-ASCII Standard Mode", False, 
                            f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("Text-to-ASCII Standard Mode", False, f"Exception: {str(e)}")
        
        # Test with extended ASCII mode
        try:
            self.session.put(f"{self.base_url}/settings", json={"ascii_mode": "extended"})
            
            # Test character beyond standard ASCII (if any)
            update_data = {"input": "Café"}  # é has ASCII value 233
            response = self.session.put(f"{self.base_url}/operations/{operation_id}", 
                                      json=update_data)
            if response.status_code == 200:
                result = response.json()
                # Should work in extended mode
                self.log_test("Text-to-ASCII Extended Mode", True, 
                            f"Extended ASCII conversion: Café -> {result.get('output')}")
            else:
                self.log_test("Text-to-ASCII Extended Mode", False, 
                            f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Text-to-ASCII Extended Mode", False, f"Exception: {str(e)}")
        
        # Create ASCII-to-text operation for testing
        ascii_operation_id = None
        try:
            operation_data = {
                "input": "72, 105",
                "output": "Hi",
                "type": "ascii-to-text",
                "custom_name": "ASCII to Text Test",
                "ascii_mode": "standard"
            }
            response = self.session.post(f"{self.base_url}/operations", json=operation_data)
            if response.status_code == 200:
                ascii_operation_id = response.json().get('id')
        except:
            pass
        
        if ascii_operation_id:
            # Test ASCII-to-text conversion
            try:
                update_data = {"input": "72, 101, 108, 108, 111"}  # Hello
                response = self.session.put(f"{self.base_url}/operations/{ascii_operation_id}", 
                                          json=update_data)
                if response.status_code == 200:
                    result = response.json()
                    if result.get('output') == "Hello":
                        self.log_test("ASCII-to-Text Conversion", True, 
                                    f"Correct conversion: {update_data['input']} -> {result.get('output')}")
                    else:
                        self.log_test("ASCII-to-Text Conversion", False, 
                                    f"Expected 'Hello', got '{result.get('output')}'")
                else:
                    self.log_test("ASCII-to-Text Conversion", False, 
                                f"Status: {response.status_code}")
            except Exception as e:
                self.log_test("ASCII-to-Text Conversion", False, f"Exception: {str(e)}")
        
        # Test error handling for invalid ASCII values
        if ascii_operation_id:
            try:
                # Test invalid ASCII value (non-numeric)
                update_data = {"input": "72, abc, 108"}
                response = self.session.put(f"{self.base_url}/operations/{ascii_operation_id}", 
                                          json=update_data)
                if response.status_code == 400:
                    self.log_test("Error Handling - Invalid ASCII", True, 
                                "Correctly rejected non-numeric ASCII value")
                else:
                    self.log_test("Error Handling - Invalid ASCII", False, 
                                f"Expected 400 error, got: {response.status_code}")
            except Exception as e:
                self.log_test("Error Handling - Invalid ASCII", False, f"Exception: {str(e)}")
            
            # Test out-of-range ASCII values (set to standard mode first)
            try:
                self.session.put(f"{self.base_url}/settings", json={"ascii_mode": "standard"})
                update_data = {"input": "72, 300, 108"}  # 300 is beyond standard ASCII
                response = self.session.put(f"{self.base_url}/operations/{ascii_operation_id}", 
                                          json=update_data)
                if response.status_code == 400:
                    self.log_test("Error Handling - Out of Range ASCII", True, 
                                "Correctly rejected out-of-range ASCII value")
                else:
                    self.log_test("Error Handling - Out of Range ASCII", False, 
                                f"Expected 400 error, got: {response.status_code}")
            except Exception as e:
                self.log_test("Error Handling - Out of Range ASCII", False, f"Exception: {str(e)}")
    
    def test_mongodb_integration(self):
        """Test MongoDB integration and data persistence"""
        print("\n=== Testing MongoDB Integration ===")
        
        # Test data persistence across requests
        operation_id = None
        try:
            # Create an operation
            operation_data = {
                "input": "Persistence Test",
                "output": "80, 101, 114, 115, 105, 115, 116, 101, 110, 99, 101, 32, 84, 101, 115, 116",
                "type": "text-to-ascii",
                "custom_name": "MongoDB Test",
                "ascii_mode": "standard"
            }
            response = self.session.post(f"{self.base_url}/operations", json=operation_data)
            if response.status_code == 200:
                operation_id = response.json().get('id')
                
                # Retrieve it in a separate request
                time.sleep(0.1)  # Small delay
                get_response = self.session.get(f"{self.base_url}/operations/{operation_id}")
                if get_response.status_code == 200:
                    retrieved_op = get_response.json()
                    if retrieved_op.get('custom_name') == "MongoDB Test":
                        self.log_test("MongoDB Data Persistence", True, 
                                    "Data persisted correctly across requests")
                    else:
                        self.log_test("MongoDB Data Persistence", False, 
                                    f"Data mismatch: {retrieved_op}")
                else:
                    self.log_test("MongoDB Data Persistence", False, 
                                f"Could not retrieve operation: {get_response.status_code}")
            else:
                self.log_test("MongoDB Data Persistence", False, 
                            f"Could not create operation: {response.status_code}")
        except Exception as e:
            self.log_test("MongoDB Data Persistence", False, f"Exception: {str(e)}")
        
        # Test BSON/JSON serialization with timestamps and UUIDs
        try:
            response = self.session.get(f"{self.base_url}/operations")
            if response.status_code == 200:
                operations = response.json()
                if operations and isinstance(operations, list):
                    op = operations[0]
                    # Check if UUID and timestamp are properly serialized
                    if ('id' in op and 'timestamp' in op and 
                        isinstance(op['id'], str) and isinstance(op['timestamp'], str)):
                        self.log_test("BSON/JSON Serialization", True, 
                                    "UUIDs and timestamps properly serialized")
                    else:
                        self.log_test("BSON/JSON Serialization", False, 
                                    f"Serialization issues: {op}")
                else:
                    self.log_test("BSON/JSON Serialization", False, 
                                "No operations to test serialization")
            else:
                self.log_test("BSON/JSON Serialization", False, 
                            f"Could not get operations: {response.status_code}")
        except Exception as e:
            self.log_test("BSON/JSON Serialization", False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all tests and generate summary"""
        print(f"Starting comprehensive backend API tests for ASCII Converter")
        print(f"Backend URL: {self.base_url}")
        print("=" * 60)
        
        # Run all test suites
        self.test_settings_endpoints()
        self.test_operations_crud()
        self.test_conversion_logic()
        self.test_mongodb_integration()
        
        # Generate summary
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        print("\nDetailed Results:")
        for result in self.test_results:
            print(f"{result['status']}: {result['test']}")
            if result['details'] and not result['success']:
                print(f"   Error: {result['details']}")
        
        # Return summary for test_result.md
        return {
            'total_tests': total,
            'passed': passed,
            'failed': total - passed,
            'success_rate': (passed/total)*100,
            'critical_failures': [r for r in self.test_results if not r['success']],
            'all_results': self.test_results
        }

if __name__ == "__main__":
    tester = ASCIIConverterTester()
    summary = tester.run_all_tests()
    
    print(f"\nTest completed. Results saved for reporting.")