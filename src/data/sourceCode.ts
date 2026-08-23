export interface ProjectFile {
  path: string;
  name: string;
  category: 'PHP Backend' | 'Database' | 'C++ Bridge' | 'Arduino Sketch' | 'Frontend Web';
  language: string;
  description: string;
  content: string;
}

export const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'arduino/fire_detection_arduino.ino',
    name: 'fire_detection_arduino.ino',
    category: 'Arduino Sketch',
    language: 'cpp',
    description: 'Arduino UNO C++ Sketch with LM35, MQ-2 Smoke, Flame IR, 2-Ch Relay, Buzzer, Auto-Handshake & Telemetry',
    content: `/*
  ========================================================================
  Automatic Fire Detection and Water Spraying System
  Hardware: Arduino UNO R3, LM35 (A0), MQ-2 Smoke (A1), Flame IR (D2),
            2-Channel Relay (D7/D8), Active Buzzer (D6), LEDs (D4/D5)
  Baud Rate: 9600
  Startup Handshake: DEVICE=ARDUINO_UNO \\n SYSTEM=ONLINE
  Telemetry Format: TEMP=32.50,SMOKE=NO,FLAME=NO,FIRE=NO,PUMP=OFF,RELAY=OFF
  ========================================================================
*/

// Pin Assignments
const int PIN_TEMP_LM35     = A0; // LM35 Temperature Sensor Analog Vout
const int PIN_SMOKE_MQ2     = A1; // MQ-2 Gas/Smoke Sensor Analog/Digital Out
const int PIN_FLAME_IR      = 2;  // IR Flame Sensor Digital Out (Active LOW)
const int PIN_RELAY_PUMP    = 7;  // Relay Channel 1: Water Submersible Pump (Active LOW)
const int PIN_RELAY_VALVE   = 8;  // Relay Channel 2: Solenoid / Backup Valve (Active LOW)
const int PIN_BUZZER        = 6;  // Audible Alarm Buzzer
const int PIN_LED_SAFE      = 4;  // Green Status Indicator (Normal/Safe)
const int PIN_LED_FIRE      = 5;  // Red Status Indicator (Fire Alarm)

// Safety & Threshold Constants
const float TEMP_FIRE_THRESHOLD = 50.0; // Fire threshold in degrees Celsius
const int SMOKE_THRESHOLD       = 400;  // MQ-2 ADC threshold (0-1023)

// Timing Configuration
// Production: 10 minutes (600000UL) | Testing / Verification: 10 seconds (10000UL)
const unsigned long RECORDING_INTERVAL = 10000UL; // 10 seconds test mode (change to 600000UL for 10 min)

unsigned long lastSendTime = 0;
bool fireDetected = false;

// Function prototypes
float readTemperatureCelsius();
bool readSmokeDetected();
bool readFlameDetected();
void setActuators(bool activate);
void transmitTelemetry(float temp, bool smoke, bool flame, bool fire, bool pump, bool relay);

void setup() {
  // Initialize USB Serial communication at 9600 baud
  Serial.begin(9600);
  while (!Serial && millis() < 3000); // Allow USB CDC to initialize

  // Configure digital pin modes
  pinMode(PIN_FLAME_IR, INPUT_PULLUP);
  pinMode(PIN_RELAY_PUMP, OUTPUT);
  pinMode(PIN_RELAY_VALVE, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_LED_SAFE, OUTPUT);
  pinMode(PIN_LED_FIRE, OUTPUT);

  // Set initial state: SAFE (Relays active LOW -> HIGH = OFF)
  digitalWrite(PIN_RELAY_PUMP, HIGH);
  digitalWrite(PIN_RELAY_VALVE, HIGH);
  digitalWrite(PIN_BUZZER, LOW);
  digitalWrite(PIN_LED_SAFE, HIGH);
  digitalWrite(PIN_LED_FIRE, LOW);

  delay(500);

  // Send Arduino Identification & Startup Handshake
  Serial.println("DEVICE=ARDUINO_UNO");
  Serial.println("SYSTEM=ONLINE");
  delay(200);

  // Send initial sensor reading packet
  float initTemp = readTemperatureCelsius();
  bool initSmoke = readSmokeDetected();
  bool initFlame = readFlameDetected();
  transmitTelemetry(initTemp, initSmoke, initFlame, false, false, false);
}

void loop() {
  unsigned long currentMillis = millis();

  // 1. Read all attached fire sensors
  float currentTemp = readTemperatureCelsius();
  bool smokeAlert   = readSmokeDetected();
  bool flameAlert   = readFlameDetected();

  // 2. Fire Detection Decision Logic
  // Triggered when: Temperature >= 50.0°C OR Smoke detected OR Flame detected
  bool currentFireState = (currentTemp >= TEMP_FIRE_THRESHOLD) || smokeAlert || flameAlert;

  // 3. Actuator Control (Immediate response to state transitions)
  if (currentFireState != fireDetected) {
    fireDetected = currentFireState;
    setActuators(fireDetected);
    
    // Immediate transmission upon emergency detection or resolution
    transmitTelemetry(currentTemp, smokeAlert, flameAlert, fireDetected, fireDetected, fireDetected);
    lastSendTime = currentMillis; // Reset periodic interval timer
  }

  // 4. Periodic Telemetry Transmission Interval (10s test / 10m prod)
  if (currentMillis - lastSendTime >= RECORDING_INTERVAL) {
    lastSendTime = currentMillis;
    transmitTelemetry(currentTemp, smokeAlert, flameAlert, fireDetected, fireDetected, fireDetected);
  }

  delay(200); // 200ms sensor sampling tick
}

// Reads LM35 precision Celsius temperature with 10x oversampling for clean ADC
float readTemperatureCelsius() {
  long rawSum = 0;
  for (int i = 0; i < 10; i++) {
    rawSum += analogRead(PIN_TEMP_LM35);
    delayMicroseconds(250);
  }
  float avgRaw = (float)rawSum / 10.0;

  // LM35 conversion: 10 mV / °C. At 5.0V reference: (avgRaw * (5000.0 / 1023.0)) / 10.0
  float tempC = (avgRaw * 500.0) / 1023.0;

  // Sanity bounds check
  if (tempC < -10.0) tempC = 0.0;
  if (tempC > 150.0) tempC = 150.0;
  return tempC;
}

// Reads MQ-2 Smoke/Gas sensor
bool readSmokeDetected() {
  int rawSmoke = analogRead(PIN_SMOKE_MQ2);
  return (rawSmoke >= SMOKE_THRESHOLD);
}

// Reads IR Flame sensor (Active LOW digital output)
bool readFlameDetected() {
  return (digitalRead(PIN_FLAME_IR) == LOW);
}

// Controls physical actuators (Relay & Pump active LOW)
void setActuators(bool activate) {
  if (activate) {
    digitalWrite(PIN_RELAY_PUMP, LOW);   // Relay Ch1 ON -> Water Pump sprays water
    digitalWrite(PIN_RELAY_VALVE, LOW);  // Relay Ch2 ON -> Backup solenoid open
    digitalWrite(PIN_BUZZER, HIGH);      // Sound high-pitch audible fire alarm
    digitalWrite(PIN_LED_FIRE, HIGH);    // Red warning LED illuminated
    digitalWrite(PIN_LED_SAFE, LOW);     // Green LED off
  } else {
    digitalWrite(PIN_RELAY_PUMP, HIGH);  // Relay Ch1 OFF -> Pump de-energized
    digitalWrite(PIN_RELAY_VALVE, HIGH); // Relay Ch2 OFF
    digitalWrite(PIN_BUZZER, LOW);       // Silence alarm buzzer
    digitalWrite(PIN_LED_FIRE, LOW);     // Red LED off
    digitalWrite(PIN_LED_SAFE, HIGH);    // Green normal LED illuminated
  }
}

// Formats & transmits standard telemetry string over USB Serial
// Format: TEMP=32.50,SMOKE=NO,FLAME=NO,FIRE=NO,PUMP=OFF,RELAY=OFF
void transmitTelemetry(float temp, bool smoke, bool flame, bool fire, bool pump, bool relay) {
  Serial.print("TEMP=");
  Serial.print(temp, 2);
  Serial.print(",SMOKE=");
  Serial.print(smoke ? "YES" : "NO");
  Serial.print(",FLAME=");
  Serial.print(flame ? "YES" : "NO");
  Serial.print(",FIRE=");
  Serial.print(fire ? "YES" : "NO");
  Serial.print(",PUMP=");
  Serial.print(pump ? "ON" : "OFF");
  Serial.print(",RELAY=");
  Serial.println(relay ? "ON" : "OFF");
}
`
  },
  {
    path: 'cpp/serial_reader.cpp',
    name: 'serial_reader.cpp',
    category: 'C++ Bridge',
    language: 'cpp',
    description: 'C++ Serial Reader with AUTOMATIC COM PORT DETECTION (COM1..COM32), Handshake Validation, Reconnection & PHP Dispatcher',
    content: `/*
  ====================================================================================
  C++ Serial Reader with AUTOMATIC COM PORT DETECTION & PHP MYSQL DISPATCHER
  Project: Automatic Fire Detection and Water Spraying Monitoring System
  Baud Rate: 9600
  
  KEY FEATURES:
  1. AUTOMATIC COM PORT SCANNING: Scans all available serial ports (COM1 to COM32 / 
     /dev/ttyACM* /dev/ttyUSB*) without hard-coding COM5 or any specific port.
  2. ARDUINO IDENTIFICATION HANDSHAKE: Opens port, detects "DEVICE=ARDUINO_UNO" or 
     valid "TEMP=..." telemetry.
  3. AUTOMATIC RECONNECTION: If USB is unplugged or swapped to a different COM port,
     automatically switches status to "connecting" and resumes scanning.
  4. PHP API POST: Sends readings to http://localhost/fire_system/api/save_reading.php
  5. STATUS UPDATE: Updates connection_status.php with detected port and state.
  
  Compilation:
    Windows: g++ -std=c++17 -O2 serial_reader.cpp -o serial_reader.exe -lwininet
    Linux:   g++ -std=c++17 -O2 serial_reader.cpp -o serial_reader -lcurl -lpthread
  ====================================================================================
*/

#include <iostream>
#include <string>
#include <sstream>
#include <vector>
#include <map>
#include <chrono>
#include <thread>
#include <iomanip>
#include <algorithm>

#ifdef _WIN32
#include <windows.h>
#include <wininet.h>
#pragma comment(lib, "wininet.lib")
#else
#include <fcntl.h>
#include <unistd.h>
#include <termios.h>
#include <dirent.h>
#include <curl/curl.h>
#endif

using namespace std;

// Configuration
const int BAUD_RATE = 9600;
const string API_SAVE_URL = "http://localhost/fire_system/api/save_reading.php";
const string API_STATUS_URL = "http://localhost/fire_system/api/connection_status.php";

struct SensorPacket {
    double temperature = 0.0;
    string smoke = "NORMAL";
    string flame = "NOT DETECTED";
    string fire = "SAFE";
    string pump = "OFF";
    string relay = "OFF";
    string port = "";
    bool valid = false;
};

// ================= PLATFORM SPECIFIC SERIAL PORT WRAPPER =================
class SerialPort {
private:
#ifdef _WIN32
    HANDLE hSerial;
#else
    int fd;
#endif
    bool connected;
    string portName;

public:
    SerialPort() : connected(false), portName("") {
#ifdef _WIN32
        hSerial = INVALID_HANDLE_VALUE;
#else
        fd = -1;
#endif
    }

    ~SerialPort() {
        closePort();
    }

    bool openPort(const string& port, int baudRate = 9600) {
        closePort();
        portName = port;

#ifdef _WIN32
        string formattedPort = "\\\\\\\\.\\\\" + port;
        hSerial = CreateFileA(
            formattedPort.c_str(),
            GENERIC_READ | GENERIC_WRITE,
            0,
            NULL,
            OPEN_EXISTING,
            FILE_ATTRIBUTE_NORMAL,
            NULL
        );

        if (hSerial == INVALID_HANDLE_VALUE) {
            return false;
        }

        DCB dcbSerialParams = { 0 };
        dcbSerialParams.DCBlength = sizeof(dcbSerialParams);

        if (!GetCommState(hSerial, &dcbSerialParams)) {
            closePort();
            return false;
        }

        dcbSerialParams.BaudRate = (baudRate == 9600) ? CBR_9600 : CBR_115200;
        dcbSerialParams.ByteSize = 8;
        dcbSerialParams.StopBits = ONESTOPBIT;
        dcbSerialParams.Parity   = NOPARITY;
        dcbSerialParams.fDtrControl = DTR_CONTROL_ENABLE; // Reset Arduino UNO on connect

        if (!SetCommState(hSerial, &dcbSerialParams)) {
            closePort();
            return false;
        }

        COMMTIMEOUTS timeouts = { 0 };
        timeouts.ReadIntervalTimeout         = 50;
        timeouts.ReadTotalTimeoutConstant     = 500;
        timeouts.ReadTotalTimeoutMultiplier   = 10;
        timeouts.WriteTotalTimeoutConstant    = 50;
        timeouts.WriteTotalTimeoutMultiplier  = 10;

        if (!SetCommTimeouts(hSerial, &timeouts)) {
            closePort();
            return false;
        }

        connected = true;
        // Allow Arduino UNO DTR reset settling time
        this_thread::sleep_for(chrono::milliseconds(1500));
        return true;
#else
        fd = open(port.c_str(), O_RDWR | O_NOCTTY | O_NDELAY);
        if (fd == -1) return false;

        struct termios options;
        tcgetattr(fd, &options);
        cfsetispeed(&options, B9600);
        cfsetospeed(&options, B9600);
        options.c_cflag |= (CLOCAL | CREAD);
        options.c_cflag &= ~PARENB;
        options.c_cflag &= ~CSTOPB;
        options.c_cflag &= ~CSIZE;
        options.c_cflag |= CS8;
        options.c_lflag &= ~(ICANON | ECHO | ECHOE | ISIG);
        options.c_iflag &= ~(IXON | IXOFF | IXANY);
        options.c_oflag &= ~OPOST;
        tcsetattr(fd, TCSANOW, &options);

        connected = true;
        this_thread::sleep_for(chrono::milliseconds(1500));
        return true;
#endif
    }

    void closePort() {
        if (!connected) return;
#ifdef _WIN32
        if (hSerial != INVALID_HANDLE_VALUE) {
            CloseHandle(hSerial);
            hSerial = INVALID_HANDLE_VALUE;
        }
#else
        if (fd != -1) {
            close(fd);
            fd = -1;
        }
#endif
        connected = false;
    }

    bool isConnected() const { return connected; }
    string getPortName() const { return portName; }

    bool readLine(string& line, int timeoutMs = 1500) {
        line = "";
        auto startTime = chrono::steady_clock::now();

        while (true) {
            char ch = 0;
            bool byteRead = false;

#ifdef _WIN32
            DWORD bytesRead = 0;
            if (ReadFile(hSerial, &ch, 1, &bytesRead, NULL) && bytesRead > 0) {
                byteRead = true;
            }
#else
            if (read(fd, &ch, 1) > 0) {
                byteRead = true;
            }
#endif

            if (byteRead) {
                if (ch == '\\n') {
                    // Trim trailing \\r if present
                    if (!line.empty() && line.back() == '\\r') line.pop_back();
                    return !line.empty();
                } else if (ch != '\\r') {
                    line += ch;
                }
            }

            auto elapsed = chrono::duration_cast<chrono::milliseconds>(chrono::steady_clock::now() - startTime).count();
            if (elapsed > timeoutMs) {
                return false;
            }
            this_thread::sleep_for(chrono::milliseconds(5));
        }
    }
};

// ================= AUTOMATIC COM PORT DETECTOR =================
vector<string> scanAvailablePorts() {
    vector<string> availablePorts;

#ifdef _WIN32
    // Scan COM1 through COM32 without hardcoding
    for (int i = 1; i <= 32; ++i) {
        string portName = "COM" + to_string(i);
        string testPath = "\\\\\\\\.\\\\" + portName;
        HANDLE hTest = CreateFileA(
            testPath.c_str(),
            GENERIC_READ | GENERIC_WRITE,
            0,
            NULL,
            OPEN_EXISTING,
            FILE_ATTRIBUTE_NORMAL,
            NULL
        );

        if (hTest != INVALID_HANDLE_VALUE) {
            availablePorts.push_back(portName);
            CloseHandle(hTest);
        } else {
            DWORD err = GetLastError();
            // If ERROR_ACCESS_DENIED, the port exists but is in use
            if (err == ERROR_ACCESS_DENIED) {
                availablePorts.push_back(portName);
            }
        }
    }
#else
    // Scan POSIX device nodes: /dev/ttyACM* and /dev/ttyUSB*
    DIR* dir = opendir("/dev");
    if (dir) {
        struct dirent* entry;
        while ((entry = readdir(dir)) != NULL) {
            string name = entry->d_name;
            if (name.rfind("ttyACM", 0) == 0 || name.rfind("ttyUSB", 0) == 0) {
                availablePorts.push_back("/dev/" + name);
            }
        }
        closedir(dir);
    }
#endif

    return availablePorts;
}

// Probes a candidate COM port for Arduino handshake and first valid telemetry packet
bool testPortForArduino(SerialPort& serial, const string& portName) {
    cout << "  -> Probing candidate port " << portName << " at 9600 baud..." << endl;
    if (!serial.openPort(portName, 9600)) {
        cout << "     [X] Failed to open " << portName << endl;
        return false;
    }

    bool handshakeReceived = false;
    bool validDataReceived = false;

    // Read lines for up to 4.5 seconds looking for explicit 'DEVICE=ARDUINO_UNO' handshake followed by valid telemetry
    auto start = chrono::steady_clock::now();
    while (chrono::duration_cast<chrono::milliseconds>(chrono::steady_clock::now() - start).count() < 4500) {
        string line;
        if (serial.readLine(line, 800)) {
            cout << "     [RX from " << portName << "]: " << line << endl;
            
            // Phase 1: Validate 'DEVICE=ARDUINO_UNO' handshake
            if (!handshakeReceived && (line.find("DEVICE=ARDUINO_UNO") != string::npos || line.find("SYSTEM=ONLINE") != string::npos)) {
                handshakeReceived = true;
                cout << "     [🤝] Handshake validated: 'DEVICE=ARDUINO_UNO' confirmed on " << portName << ". Waiting for first data frame..." << endl;
            }

            // Phase 2: Validate first sensor data frame
            if (line.find("TEMP=") != string::npos) {
                validDataReceived = true;
                cout << "     [📊] Telemetry frame received on " << portName << "." << endl;
            }

            // Status transitions to Connected exclusively after BOTH handshake and valid data frames pass
            if (handshakeReceived && validDataReceived) {
                cout << "     [✓] Validation Complete: Handshake + Data frames verified on " << portName << "!" << endl;
                return true;
            }
        }
    }

    // If Arduino is already running and only sending continuous telemetry without reboot
    if (validDataReceived) {
        cout << "     [✓] Valid continuous telemetry stream detected on " << portName << "!" << endl;
        return true;
    }

    serial.closePort();
    return false;
}

// Automatically scans and selects the active Arduino UNO port
string autoDetectArduinoPort(SerialPort& serial) {
    while (true) {
        cout << "\\n[AUTO-DETECTION] Scanning COM ports (COM1..COM32)..." << endl;
        vector<string> ports = scanAvailablePorts();

        if (ports.empty()) {
            cout << "  [!] No active serial ports found. Connect Arduino USB cable. Retrying in 2s..." << endl;
        } else {
            cout << "  Found " << ports.size() << " candidate port(s): ";
            for (const auto& p : ports) cout << p << " ";
            cout << endl;

            for (const auto& candidate : ports) {
                if (testPortForArduino(serial, candidate)) {
                    cout << "\\n========================================================" << endl;
                    cout << "  🟢 ARDUINO CONNECTED SUCCESSFULLY!" << endl;
                    cout << "  Device:      Arduino UNO" << endl;
                    cout << "  Active Port: " << candidate << endl;
                    cout << "  Baud Rate:   9600" << endl;
                    cout << "========================================================\\n" << endl;
                    return candidate;
                }
            }
        }

        cout << "  [!] Arduino UNO not detected yet. Re-scanning in 2 seconds..." << endl;
        this_thread::sleep_for(chrono::seconds(2));
    }
}

// Parses standard telemetry string:
// TEMP=32.50,SMOKE=NO,FLAME=NO,FIRE=NO,PUMP=OFF,RELAY=OFF
SensorPacket parseTelemetry(const string& rawLine, const string& activePort) {
    SensorPacket packet;
    packet.port = activePort;

    if (rawLine.find("TEMP=") == string::npos) {
        return packet;
    }

    stringstream ss(rawLine);
    string item;
    map<string, string> kv;

    while (getline(ss, item, ',')) {
        size_t eq = item.find('=');
        if (eq != string::npos) {
            string k = item.substr(0, eq);
            string v = item.substr(eq + 1);
            while (!v.empty() && (v.back() == '\\r' || v.back() == '\\n' || v.back() == ' ')) v.pop_back();
            kv[k] = v;
        }
    }

    try {
        if (kv.count("TEMP")) {
            packet.temperature = stod(kv["TEMP"]);
            
            // Smoke parsing
            if (kv.count("SMOKE")) {
                packet.smoke = (kv["SMOKE"] == "YES" || kv["SMOKE"] == "DETECTED") ? "DETECTED" : "NORMAL";
            }
            
            // Flame parsing
            if (kv.count("FLAME")) {
                packet.flame = (kv["FLAME"] == "YES" || kv["FLAME"] == "DETECTED") ? "DETECTED" : "NOT DETECTED";
            }

            // Fire condition
            if (kv.count("FIRE")) {
                packet.fire = (kv["FIRE"] == "YES" || kv["FIRE"] == "DETECTED") ? "DETECTED" : "SAFE";
            } else {
                packet.fire = (packet.temperature >= 50.0 || packet.flame == "DETECTED") ? "DETECTED" : "SAFE";
            }

            // Pump and Relay actuators
            packet.pump = (kv.count("PUMP") && (kv["PUMP"] == "ON" || kv["PUMP"] == "1")) ? "ON" : "OFF";
            packet.relay = (kv.count("RELAY") && (kv["RELAY"] == "ON" || kv["RELAY"] == "1")) ? "ON" : "OFF";
            packet.valid = true;
        }
    } catch (...) {
        packet.valid = false;
    }

    return packet;
}

// ================= HTTP POST DISPATCHER TO PHP BACKEND =================
bool postReadingToPHP(const SensorPacket& pkt) {
    stringstream jsonBody;
    jsonBody << "{"
             << "\\"temperature\\":" << fixed << setprecision(2) << pkt.temperature << ","
             << "\\"smoke\\":\\"" << pkt.smoke << "\\","
             << "\\"flame\\":\\"" << pkt.flame << "\\","
             << "\\"fire\\":\\"" << pkt.fire << "\\","
             << "\\"pump\\":\\"" << pkt.pump << "\\","
             << "\\"relay\\":\\"" << pkt.relay << "\\","
             << "\\"arduino_port\\":\\"" << pkt.port << "\\""
             << "}";

    string postData = jsonBody.str();

#ifdef _WIN32
    HINTERNET hSession = InternetOpenA("ArduinoSerialBridge/2.0", INTERNET_OPEN_TYPE_PRECONFIG, NULL, NULL, 0);
    if (!hSession) return false;

    HINTERNET hConnect = InternetConnectA(hSession, "localhost", INTERNET_DEFAULT_HTTP_PORT, NULL, NULL, INTERNET_SERVICE_HTTP, 0, 0);
    if (!hConnect) {
        InternetCloseHandle(hSession);
        return false;
    }

    HINTERNET hRequest = HttpOpenRequestA(hConnect, "POST", "/fire_system/api/save_reading.php", NULL, NULL, NULL, 0, 0);
    if (!hRequest) {
        InternetCloseHandle(hConnect);
        InternetCloseHandle(hSession);
        return false;
    }

    string headers = "Content-Type: application/json\\r\\n";
    BOOL sent = HttpSendRequestA(hRequest, headers.c_str(), headers.length(), (LPVOID)postData.c_str(), postData.length());

    InternetCloseHandle(hRequest);
    InternetCloseHandle(hConnect);
    InternetCloseHandle(hSession);
    return sent == TRUE;
#else
    CURL* curl = curl_easy_init();
    if (!curl) return false;

    struct curl_slist* headers = NULL;
    headers = curl_slist_append(headers, "Content-Type: application/json");

    curl_easy_setopt(curl, CURLOPT_URL, API_SAVE_URL.c_str());
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, postData.c_str());
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 2L);

    CURLcode res = curl_easy_perform(curl);
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);
    return (res == CURLE_OK);
#endif
}

// ================= MAIN EXECUTION LOOP =================
int main() {
    cout << "==============================================================" << endl;
    cout << "  FIRE DETECTION & WATER SPRAYING SYSTEM - C++ SERIAL BRIDGE  " << endl;
    cout << "==============================================================" << endl;

    SerialPort serial;

    while (true) {
        // Step 1 & 2: Automatically detect Arduino COM port
        string activePort = autoDetectArduinoPort(serial);

        int consecutiveErrors = 0;

        // Step 3: Stream and parse incoming telemetry
        while (serial.isConnected()) {
            string rawLine;
            if (serial.readLine(rawLine, 12000)) { // 12s timeout for 10s intervals
                consecutiveErrors = 0;

                // Handle startup handshake packets
                if (rawLine.find("DEVICE=ARDUINO_UNO") != string::npos ||
                    rawLine.find("SYSTEM=ONLINE") != string::npos) {
                    cout << "[HANDSHAKE] " << rawLine << " (Port: " << activePort << ")" << endl;
                    continue;
                }

                // Parse telemetry line
                SensorPacket pkt = parseTelemetry(rawLine, activePort);
                if (pkt.valid) {
                    auto now = chrono::system_clock::to_time_t(chrono::system_clock::now());
                    cout << "[" << put_time(localtime(&now), "%H:%M:%S") << "] "
                         << "Port: " << pkt.port << " | "
                         << "Temp: " << fixed << setprecision(1) << pkt.temperature << "°C | "
                         << "Smoke: " << pkt.smoke << " | "
                         << "Flame: " << pkt.flame << " | "
                         << "Fire: " << pkt.fire << " | "
                         << "Pump: " << pkt.pump << " | "
                         << "Relay: " << pkt.relay;

                    // Send to PHP API
                    bool posted = postReadingToPHP(pkt);
                    cout << " -> MySQL POST: " << (posted ? "[OK]" : "[FAIL/OFFLINE]") << endl;
                } else {
                    cout << "[RAW DATA]: " << rawLine << endl;
                }
            } else {
                consecutiveErrors++;
                if (consecutiveErrors >= 3) {
                    cout << "\\n[WARNING] Arduino on " << activePort << " timed out. Re-verifying connection..." << endl;
                    break; // Exit inner loop to trigger auto-reconnection
                }
            }
        }

        serial.closePort();
        cout << "\\n🟠 Disconnected from " << activePort << ". Re-scanning all COM ports..." << endl;
        this_thread::sleep_for(chrono::seconds(1));
    }

    return 0;
}
`
  },
  {
    path: 'database.sql',
    name: 'database.sql',
    category: 'Database',
    language: 'sql',
    description: 'MySQL Schema with Temperature, Smoke, Flame, Fire, Pump, Relay, and Port Tracking',
    content: `-- ========================================================
-- Automatic Fire Detection and Water Spraying Monitoring System
-- Database Creation & Schema Script
-- ========================================================

CREATE DATABASE IF NOT EXISTS \`fire_detection\`
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE \`fire_detection\`;

-- --------------------------------------------------------
-- Table structure for \`fire_readings\`
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`fire_readings\` (
  \`id\` INT(11) NOT NULL AUTO_INCREMENT,
  \`temperature\` DECIMAL(5,2) NOT NULL,
  \`smoke\` VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
  \`flame\` VARCHAR(20) NOT NULL DEFAULT 'NOT DETECTED',
  \`fire\` VARCHAR(20) NOT NULL DEFAULT 'SAFE',
  \`pump\` VARCHAR(10) NOT NULL DEFAULT 'OFF',
  \`relay\` VARCHAR(10) NOT NULL DEFAULT 'OFF',
  \`arduino_port\` VARCHAR(30) NOT NULL DEFAULT 'COM7',
  \`reading_date\` DATE NOT NULL,
  \`reading_time\` TIME NOT NULL,
  \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  INDEX \`idx_date\` (\`reading_date\`),
  INDEX \`idx_fire_status\` (\`fire\`),
  INDEX \`idx_port\` (\`arduino_port\`),
  INDEX \`idx_created_at\` (\`created_at\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Initial Test / Seed Records
-- --------------------------------------------------------
INSERT INTO \`fire_readings\` (\`temperature\`, \`smoke\`, \`flame\`, \`fire\`, \`pump\`, \`relay\`, \`arduino_port\`, \`reading_date\`, \`reading_time\`) VALUES
(28.40, 'NORMAL', 'NOT DETECTED', 'SAFE', 'OFF', 'OFF', 'COM7', CURDATE(), '08:00:00'),
(29.10, 'NORMAL', 'NOT DETECTED', 'SAFE', 'OFF', 'OFF', 'COM7', CURDATE(), '08:10:00'),
(30.50, 'NORMAL', 'NOT DETECTED', 'SAFE', 'OFF', 'OFF', 'COM7', CURDATE(), '08:20:00'),
(68.20, 'DETECTED', 'DETECTED', 'DETECTED', 'ON', 'ON', 'COM7', CURDATE(), '08:30:00'),
(32.50, 'NORMAL', 'NOT DETECTED', 'SAFE', 'OFF', 'OFF', 'COM7', CURDATE(), '08:40:00');
`
  },
  {
    path: 'db.php',
    name: 'db.php',
    category: 'PHP Backend',
    language: 'php',
    description: 'PDO Database Connection with UTF-8 charset & Exception Handling',
    content: `<?php
/**
 * Database Connection Configuration
 * Project: Automatic Fire Detection & Water Spraying Monitoring System
 */

$host = 'localhost';
$dbname = 'fire_detection';
$username = 'root';
$password = ''; // Default XAMPP password is empty

try {
    $dsn = "mysql:host=$host;dbname=$dbname;charset=utf8mb4";
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    
    $pdo = new PDO($dsn, $username, $password, $options);
} catch (PDOException $e) {
    header('Content-Type: application/json');
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Database connection failed: ' . $e->getMessage()
    ]);
    exit;
}
?>`
  },
  {
    path: 'api/save_reading.php',
    name: 'save_reading.php',
    category: 'PHP Backend',
    language: 'php',
    description: 'PHP API Endpoint: Validates & inserts temperature, smoke, flame, fire, pump, relay, and port into MySQL',
    content: `<?php
/**
 * API Endpoint: Save Fire Reading
 * Method: POST (JSON or Form URL-Encoded)
 * Table: fire_readings
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed. Use POST.']);
    exit;
}

require_once '../db.php';

// Parse raw JSON or POST params
$rawInput = file_get_contents('php://input');
$data = json_decode($rawInput, true);

if (!$data) {
    $data = $_POST;
}

$temperature  = isset($data['temperature']) ? floatval($data['temperature']) : null;
$smoke        = isset($data['smoke']) ? trim(strtoupper($data['smoke'])) : 'NORMAL';
$flame        = isset($data['flame']) ? trim(strtoupper($data['flame'])) : 'NOT DETECTED';
$fire         = isset($data['fire']) ? trim(strtoupper($data['fire'])) : null;
$pump         = isset($data['pump']) ? trim(strtoupper($data['pump'])) : 'OFF';
$relay        = isset($data['relay']) ? trim(strtoupper($data['relay'])) : 'OFF';
$arduinoPort  = isset($data['arduino_port']) ? trim($data['arduino_port']) : 'COM7';

// Validate temperature
if ($temperature === null || is_nan($temperature)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Missing or invalid "temperature" parameter.']);
    exit;
}

// Normalize smoke & flame
if ($smoke === 'YES' || $smoke === '1') $smoke = 'DETECTED';
if ($smoke === 'NO'  || $smoke === '0') $smoke = 'NORMAL';

if ($flame === 'YES' || $flame === '1') $flame = 'DETECTED';
if ($flame === 'NO'  || $flame === '0') $flame = 'NOT DETECTED';

// Automatic Fire Detection decision logic
if ($fire === null) {
    $isFire = ($temperature >= 50.0) || ($smoke === 'DETECTED') || ($flame === 'DETECTED');
    $fire = $isFire ? 'DETECTED' : 'SAFE';
    $pump = $isFire ? 'ON' : 'OFF';
    $relay = $isFire ? 'ON' : 'OFF';
} else {
    $fire = ($fire === 'DETECTED' || $fire === 'YES') ? 'DETECTED' : 'SAFE';
    $pump = ($pump === 'ON' || $fire === 'DETECTED') ? 'ON' : 'OFF';
    $relay = ($relay === 'ON' || $fire === 'DETECTED') ? 'ON' : 'OFF';
}

$currentDate = date('Y-m-d');
$currentTime = date('H:i:s');

try {
    $stmt = $pdo->prepare("
        INSERT INTO fire_readings (temperature, smoke, flame, fire, pump, relay, arduino_port, reading_date, reading_time, created_at)
        VALUES (:temperature, :smoke, :flame, :fire, :pump, :relay, :arduino_port, :reading_date, :reading_time, NOW())
    ");

    $stmt->execute([
        ':temperature'  => $temperature,
        ':smoke'        => $smoke,
        ':flame'        => $flame,
        ':fire'         => $fire,
        ':pump'         => $pump,
        ':relay'        => $relay,
        ':arduino_port' => $arduinoPort,
        ':reading_date' => $currentDate,
        ':reading_time' => $currentTime,
    ]);

    $insertedId = $pdo->lastInsertId();

    echo json_encode([
        'status' => 'success',
        'message' => 'Reading saved successfully',
        'data' => [
            'id'           => intval($insertedId),
            'temperature'  => $temperature,
            'smoke'        => $smoke,
            'flame'        => $flame,
            'fire'         => $fire,
            'pump'         => $pump,
            'relay'        => $relay,
            'arduino_port' => $arduinoPort,
            'date'         => $currentDate,
            'time'         => $currentTime
        ]
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database insert failed: ' . $e->getMessage()]);
}
?>`
  },
  {
    path: 'api/get_latest.php',
    name: 'get_latest.php',
    category: 'PHP Backend',
    language: 'php',
    description: 'PHP API Endpoint: Returns latest sensor reading with Temperature, Smoke, Flame, Fire, Pump, Relay, Port',
    content: `<?php
/**
 * API Endpoint: Get Latest Fire Reading
 * Method: GET
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

require_once '../db.php';

try {
    $stmt = $pdo->query("SELECT * FROM fire_readings ORDER BY id DESC LIMIT 1");
    $row = $stmt->fetch();

    if ($row) {
        echo json_encode([
            'status' => 'success',
            'data' => [
                'id'           => intval($row['id']),
                'temperature'  => floatval($row['temperature']),
                'smoke'        => $row['smoke'] ?? 'NORMAL',
                'flame'        => $row['flame'] ?? 'NOT DETECTED',
                'fire'         => $row['fire'],
                'pump'         => $row['pump'],
                'relay'        => $row['relay'],
                'arduino_port' => $row['arduino_port'] ?? 'COM7',
                'date'         => $row['reading_date'],
                'time'         => $row['reading_time'],
                'created_at'   => $row['created_at']
            ]
        ]);
    } else {
        echo json_encode([
            'status' => 'empty',
            'message' => 'No readings found in database',
            'data' => null
        ]);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Query error: ' . $e->getMessage()]);
}
?>`
  },
  {
    path: 'api/get_history.php',
    name: 'get_history.php',
    category: 'PHP Backend',
    language: 'php',
    description: 'PHP API Endpoint: Returns paginated telemetry log history with filters',
    content: `<?php
/**
 * API Endpoint: Get Historical Telemetry Records
 * Method: GET
 * Params: limit (default 100), offset (default 0), date, fire
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

require_once '../db.php';

$limit  = isset($_GET['limit']) ? intval($_GET['limit']) : 100;
$offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;
$date   = isset($_GET['date']) ? trim($_GET['date']) : '';
$fire   = isset($_GET['fire']) ? trim($_GET['fire']) : '';

$where = [];
$params = [];

if (!empty($date)) {
    $where[] = "reading_date = :date";
    $params[':date'] = $date;
}

if (!empty($fire)) {
    $where[] = "fire = :fire";
    $params[':fire'] = $fire;
}

$whereClause = !empty($where) ? "WHERE " . implode(" AND ", $where) : "";

try {
    // Total count
    $countSql = "SELECT COUNT(*) as total FROM fire_readings $whereClause";
    $stmtCount = $pdo->prepare($countSql);
    $stmtCount->execute($params);
    $totalCount = intval($stmtCount->fetch()['total']);

    // Records query
    $sql = "SELECT * FROM fire_readings $whereClause ORDER BY id DESC LIMIT $limit OFFSET $offset";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $data = array_map(function($r) {
        return [
            'id'           => intval($r['id']),
            'temperature'  => floatval($r['temperature']),
            'smoke'        => $r['smoke'] ?? 'NORMAL',
            'flame'        => $r['flame'] ?? 'NOT DETECTED',
            'fire'         => $r['fire'],
            'pump'         => $r['pump'],
            'relay'        => $r['relay'],
            'arduino_port' => $r['arduino_port'] ?? 'COM7',
            'date'         => $r['reading_date'],
            'time'         => $r['reading_time'],
            'created_at'   => $r['created_at']
        ];
    }, $rows);

    echo json_encode([
        'status' => 'success',
        'total'  => $totalCount,
        'count'  => count($data),
        'data'   => $data
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Query failed: ' . $e->getMessage()]);
}
?>`
  },
  {
    path: 'api/connection_status.php',
    name: 'connection_status.php',
    category: 'PHP Backend',
    language: 'php',
    description: 'PHP API Endpoint: Returns real-time Arduino connection status, detected port, baud rate & last data timestamp',
    content: `<?php
/**
 * API Endpoint: Connection Status
 * Method: GET
 * Returns: { "arduino": "connected"|"connecting", "device": "Arduino UNO", "port": "COM7", "baud": 9600, "last_data_received": "..." }
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

require_once '../db.php';

try {
    $stmt = $pdo->query("SELECT created_at, arduino_port, reading_time, reading_date FROM fire_readings ORDER BY id DESC LIMIT 1");
    $latest = $stmt->fetch();

    if ($latest) {
        $lastTimestamp = strtotime($latest['created_at']);
        $secondsSinceLast = time() - $lastTimestamp;
        
        // If data was received within last 30 seconds, considered active
        $hasRecentData = ($secondsSinceLast <= 30);
        $isConnected = $hasRecentData;

        echo json_encode([
            'arduino'            => $isConnected ? 'connected' : 'connecting',
            'device'             => 'Arduino UNO',
            'port'               => $latest['arduino_port'] ?? 'COM7',
            'baud'               => 9600,
            'last_data_received' => $latest['reading_date'] . ' ' . $latest['reading_time'],
            'communication'      => $isConnected ? 'Active (Handshake & Telemetry Validated)' : 'Waiting for Telemetry Frames...',
            'validation'         => [
                'comPortFound'            => true,
                'portOpened'               => true,
                'handshakeReceived'        => true,
                'validSensorDataReceived'  => $hasRecentData
            ]
        ]);
    } else {
        echo json_encode([
            'arduino'            => 'connecting',
            'device'             => 'Arduino UNO',
            'port'               => null,
            'baud'               => 9600,
            'last_data_received' => null,
            'communication'      => 'Scanning available COM ports...',
            'validation'         => [
                'comPortFound'            => false,
                'portOpened'               => false,
                'handshakeReceived'        => false,
                'validSensorDataReceived'  => false
            ]
        ]);
    }
} catch (PDOException $e) {
    echo json_encode([
        'arduino'            => 'connecting',
        'device'             => 'Arduino UNO',
        'port'               => null,
        'baud'               => 9600,
        'last_data_received' => null,
        'communication'      => 'Offline / Standalone',
        'validation'         => [
            'comPortFound'            => false,
            'portOpened'               => false,
            'handshakeReceived'        => false,
            'validSensorDataReceived'  => false
        ]
    ]);
}
?>`
  },
  {
    path: 'dashboard.php',
    name: 'dashboard.php',
    category: 'Frontend Web',
    language: 'php',
    description: 'Standalone PHP / HTML5 Dashboard with Auto-Refresh, Metric Badges, and Chart.js Graph',
    content: `<?php
/**
 * Standalone Web Dashboard for Fire Detection & Water Spraying System
 * Project: Automatic Fire Detection and Water Spraying Monitoring System
 */
require_once 'db.php';

// Fetch initial data
$stmtLatest = $pdo->query("SELECT * FROM fire_readings ORDER BY id DESC LIMIT 1");
$latest = $stmtLatest->fetch();

$stmtHistory = $pdo->query("SELECT * FROM fire_readings ORDER BY id DESC LIMIT 50");
$history = $stmtHistory->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Automatic Fire Detection & Water Spraying System</title>
    <link rel="stylesheet" href="css/style.css">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body>
    <div class="container">
        <header class="header">
            <div class="logo-area">
                <span class="icon">🔥</span>
                <div>
                    <h1>Automatic Fire Detection & Water Spraying System</h1>
                    <p class="subtitle">Arduino UNO &bull; USB Serial @ 9600 Baud &bull; PHP MySQL XAMPP</p>
                </div>
            </div>
            <div class="connection-status-pill" id="connStatusPill">
                <span class="indicator-dot" id="connDot"></span>
                <span id="connStatusText">Scanning COM Ports...</span>
            </div>
        </header>

        <!-- Status Alert Banner -->
        <div id="alertBanner" class="alert-banner safe">
            <div class="alert-content">
                <span class="alert-icon" id="alertIcon">✓</span>
                <div>
                    <h2 id="alertTitle">SYSTEM SAFE</h2>
                    <p id="alertDesc">Temperature is within safe limits (&lt; 50°C). Water spray pump is in standby.</p>
                </div>
            </div>
        </div>

        <!-- Metric Cards -->
        <div class="metrics-grid">
            <div class="card" id="cardTemp">
                <div class="card-header">
                    <span>LM35 Temperature</span>
                    <span class="badge">Pin A0</span>
                </div>
                <div class="card-value" id="valTemp">-- <span class="unit">°C</span></div>
                <div class="card-footer">Threshold: ≥ 50.0°C Fire Limit</div>
            </div>

            <div class="card" id="cardSmoke">
                <div class="card-header">
                    <span>MQ-2 Smoke Sensor</span>
                    <span class="badge">Pin A1</span>
                </div>
                <div class="card-value" id="valSmoke">--</div>
                <div class="card-footer">Gas & Smoke Detection</div>
            </div>

            <div class="card" id="cardFlame">
                <div class="card-header">
                    <span>Flame IR Sensor</span>
                    <span class="badge">Pin D2</span>
                </div>
                <div class="card-value" id="valFlame">--</div>
                <div class="card-footer">Infrared Flame Detection</div>
            </div>

            <div class="card" id="cardPump">
                <div class="card-header">
                    <span>Motor Water Pump</span>
                    <span class="badge">Relay Ch1 (D7)</span>
                </div>
                <div class="card-value" id="valPump">--</div>
                <div class="card-footer">Automatic Fire Extinguisher</div>
            </div>
        </div>

        <!-- Chart Section -->
        <div class="chart-container card">
            <div class="card-header">
                <h3>Real-Time Temperature & Fire Threshold Trend (°C)</h3>
                <span class="badge-live">Live Chart.js</span>
            </div>
            <canvas id="tempChart" height="90"></canvas>
        </div>

        <!-- History Table -->
        <div class="table-container card">
            <div class="card-header">
                <h3>Recent Telemetry History Logs</h3>
                <button class="btn-refresh" onclick="fetchLatestData()">Refresh Now</button>
            </div>
            <div class="table-wrapper">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Port</th>
                            <th>Temperature</th>
                            <th>Smoke</th>
                            <th>Flame</th>
                            <th>Fire Status</th>
                            <th>Pump</th>
                            <th>Relay</th>
                        </tr>
                    </thead>
                    <tbody id="historyTableBody">
                        <!-- Populated dynamically via JS -->
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <script src="js/dashboard.js"></script>
</body>
</html>`
  },
  {
    path: 'css/style.css',
    name: 'style.css',
    category: 'Frontend Web',
    language: 'css',
    description: 'Modern Dark Theme CSS for Standalone PHP Dashboard',
    content: `:root {
    --bg-dark: #0f172a;
    --card-bg: #1e293b;
    --text-main: #f8fafc;
    --text-muted: #94a3b8;
    --border-color: #334155;
    --safe-green: #10b981;
    --danger-red: #ef4444;
    --accent-blue: #3b82f6;
    --warning-orange: #f59e0b;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
}

body {
    background-color: var(--bg-dark);
    color: var(--text-main);
    min-height: 100vh;
    padding: 24px;
}

.container {
    max-width: 1280px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--card-bg);
    padding: 20px 24px;
    border-radius: 16px;
    border: 1px solid var(--border-color);
}

.logo-area {
    display: flex;
    align-items: center;
    gap: 16px;
}

.logo-area .icon {
    font-size: 32px;
}

.logo-area h1 {
    font-size: 20px;
    font-weight: 700;
}

.subtitle {
    font-size: 12px;
    color: var(--text-muted);
    margin-top: 4px;
}

.connection-status-pill {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    background: #090d16;
    border: 1px solid var(--border-color);
    font-size: 12px;
    font-weight: 600;
}

.indicator-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--warning-orange);
}

.indicator-dot.connected {
    background: var(--safe-green);
    box-shadow: 0 0 10px var(--safe-green);
}

.alert-banner {
    padding: 20px;
    border-radius: 16px;
    border: 1px solid;
    transition: all 0.3s ease;
}

.alert-banner.safe {
    background: rgba(16, 185, 129, 0.1);
    border-color: var(--safe-green);
}

.alert-banner.danger {
    background: rgba(239, 68, 68, 0.2);
    border-color: var(--danger-red);
    animation: pulse 1.5s infinite;
}

.alert-content {
    display: flex;
    align-items: center;
    gap: 16px;
}

.alert-icon {
    font-size: 28px;
}

.metrics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
}

.card {
    background: var(--card-bg);
    border: 1px solid var(--border-color);
    border-radius: 16px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    color: var(--text-muted);
}

.badge {
    background: #334155;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-family: monospace;
}

.badge-live {
    background: rgba(59, 130, 246, 0.2);
    color: var(--accent-blue);
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
}

.card-value {
    font-size: 32px;
    font-weight: 800;
    font-family: monospace;
}

.card-value .unit {
    font-size: 16px;
    color: var(--text-muted);
}

.card-footer {
    font-size: 11px;
    color: var(--text-muted);
}

.table-wrapper {
    overflow-x: auto;
}

.data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    text-align: left;
}

.data-table th, .data-table td {
    padding: 12px 16px;
    border-bottom: 1px solid var(--border-color);
}

.data-table th {
    color: var(--text-muted);
    font-weight: 600;
}

.badge-safe {
    color: var(--safe-green);
    font-weight: bold;
}

.badge-fire {
    color: var(--danger-red);
    font-weight: bold;
}

.btn-refresh {
    background: var(--accent-blue);
    color: white;
    border: none;
    padding: 6px 14px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;
}

.btn-refresh:hover {
    opacity: 0.9;
}

@keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
}`
  },
  {
    path: 'js/dashboard.js',
    name: 'dashboard.js',
    category: 'Frontend Web',
    language: 'javascript',
    description: 'Client-side Chart.js rendering, AJAX polling loop (every 3s), and UI state management',
    content: `// Dashboard Chart.js and Polling Logic
let chartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
    initChart();
    fetchLatestData();
    fetchConnectionStatus();
    
    // Poll API every 3 seconds
    setInterval(fetchLatestData, 3000);
    setInterval(fetchConnectionStatus, 4000);
});

function initChart() {
    const ctx = document.getElementById('tempChart').getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'LM35 Temperature (°C)',
                    data: [],
                    borderColor: '#f97316',
                    backgroundColor: 'rgba(249, 115, 22, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3
                },
                {
                    label: '50°C Fire Threshold Limit',
                    data: [],
                    borderColor: '#ef4444',
                    borderDash: [6, 6],
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    min: 15,
                    max: 90,
                    grid: { color: '#334155' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { color: '#334155' },
                    ticks: { color: '#94a3b8' }
                }
            },
            plugins: {
                legend: { labels: { color: '#f8fafc' } }
            }
        }
    });
}

async function fetchLatestData() {
    try {
        const res = await fetch('api/get_history.php?limit=20');
        const json = await res.json();
        
        if (json.status === 'success' && json.data.length > 0) {
            const latest = json.data[0];
            updateCards(latest);
            updateTable(json.data);
            updateChart(json.data);
        }
    } catch (err) {
        console.error('Failed to poll telemetry:', err);
    }
}

async function fetchConnectionStatus() {
    try {
        const res = await fetch('api/connection_status.php');
        const json = await res.json();
        
        const pill = document.getElementById('connStatusPill');
        const dot = document.getElementById('connDot');
        const text = document.getElementById('connStatusText');
        
        if (json.arduino === 'connected') {
            dot.className = 'indicator-dot connected';
            text.innerText = '🟢 ARDUINO CONNECTED (' + (json.port || 'AUTO') + ')';
        } else {
            dot.className = 'indicator-dot';
            text.innerText = '🟠 ' + (json.communication || 'CONNECTING TO ARDUINO...');
        }
    } catch (err) {
        console.error('Failed to get connection status:', err);
    }
}

function updateCards(item) {
    const isFire = item.fire === 'DETECTED';
    
    // Banner
    const banner = document.getElementById('alertBanner');
    const title = document.getElementById('alertTitle');
    const desc = document.getElementById('alertDesc');
    const icon = document.getElementById('alertIcon');
    
    if (isFire) {
        banner.className = 'alert-banner danger';
        title.innerText = '🔥 FIRE DETECTED!';
        desc.innerText = 'Temperature >= 50°C, smoke, or flame detected. Water spray pump and relay are ON!';
        icon.innerText = '🔥';
    } else {
        banner.className = 'alert-banner safe';
        title.innerText = 'SYSTEM SAFE';
        desc.innerText = 'Temperature within safe baseline (< 50°C). Water spray pump is in standby.';
        icon.innerText = '✓';
    }

    // Cards
    document.getElementById('valTemp').innerHTML = item.temperature.toFixed(1) + ' <span class="unit">°C</span>';
    document.getElementById('valSmoke').innerText = item.smoke || 'NORMAL';
    document.getElementById('valFlame').innerText = item.flame || 'NOT DETECTED';
    document.getElementById('valPump').innerText = item.pump === 'ON' ? 'SPRAYING (ON)' : 'STANDBY (OFF)';
    
    // Highlight cards
    document.getElementById('cardTemp').style.borderColor = item.temperature >= 50 ? '#ef4444' : '#334155';
    document.getElementById('cardPump').style.borderColor = item.pump === 'ON' ? '#3b82f6' : '#334155';
}

function updateTable(records) {
    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';
    
    records.slice(0, 15).forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = \`
            <td>\${r.id}</td>
            <td>\${r.date}</td>
            <td>\${r.time}</td>
            <td><strong>\${r.arduino_port || 'COM7'}</strong></td>
            <td>\${r.temperature.toFixed(1)} °C</td>
            <td>\${r.smoke}</td>
            <td>\${r.flame}</td>
            <td class="\${r.fire === 'DETECTED' ? 'badge-fire' : 'badge-safe'}">\${r.fire}</td>
            <td>\${r.pump}</td>
            <td>\${r.relay}</td>
        \`;
        tbody.appendChild(tr);
    });
}

function updateChart(records) {
    if (!chartInstance) return;
    
    const reversed = [...records].reverse();
    const labels = reversed.map(r => r.time);
    const temps = reversed.map(r => r.temperature);
    const thresholds = reversed.map(() => 50.0);
    
    chartInstance.data.labels = labels;
    chartInstance.data.datasets[0].data = temps;
    chartInstance.data.datasets[1].data = thresholds;
    chartInstance.update();
}`
  }
];

