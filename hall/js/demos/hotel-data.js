// The hotel's tables, made-up guests, and the ready-made queries.

export const SCHEMA = `PRAGMA foreign_keys = ON;
CREATE TABLE Guest (Guest_ID INTEGER PRIMARY KEY AUTOINCREMENT, First_Name VARCHAR(50) NOT NULL, Last_Name VARCHAR(50) NOT NULL, Phone VARCHAR(20), Email VARCHAR(100) UNIQUE, National_ID VARCHAR(20) UNIQUE, Address VARCHAR(255));
CREATE TABLE Employee (Employee_ID INTEGER PRIMARY KEY AUTOINCREMENT, First_Name VARCHAR(50) NOT NULL, Last_Name VARCHAR(50) NOT NULL, Job_Title VARCHAR(50), Email VARCHAR(100) UNIQUE, Phone VARCHAR(20), Hire_Date DATE);
CREATE TABLE Room_Type (Room_Type_ID INTEGER PRIMARY KEY AUTOINCREMENT, Type_Name VARCHAR(50) NOT NULL UNIQUE, Description TEXT, Capacity INTEGER CHECK (Capacity > 0), Base_Price DECIMAL(10,2) CHECK (Base_Price >= 0));
CREATE TABLE Room (Room_ID INTEGER PRIMARY KEY AUTOINCREMENT, Room_Number VARCHAR(10) NOT NULL UNIQUE, Floor INTEGER CHECK (Floor >= 0), Status VARCHAR(30) DEFAULT 'Available' CHECK (Status IN ('Available','Occupied','Maintenance')), Room_Type_ID INTEGER NOT NULL REFERENCES Room_Type(Room_Type_ID));
CREATE TABLE Hotel_Service (Service_ID INTEGER PRIMARY KEY AUTOINCREMENT, Service_Name VARCHAR(100) NOT NULL UNIQUE, Description TEXT, Unit_Price DECIMAL(10,2) CHECK (Unit_Price >= 0));
CREATE TABLE Reservation (Reservation_ID INTEGER PRIMARY KEY AUTOINCREMENT, Guest_ID INTEGER NOT NULL REFERENCES Guest(Guest_ID), Employee_ID INTEGER REFERENCES Employee(Employee_ID), Booking_Date DATE NOT NULL, Check_In_Date DATE NOT NULL, Check_Out_Date DATE NOT NULL, Reservation_Status VARCHAR(30) DEFAULT 'Pending' CHECK (Reservation_Status IN ('Pending','Confirmed','Checked-In','Checked-Out','Cancelled')), CONSTRAINT chk_res_dates CHECK (Check_Out_Date > Check_In_Date AND Check_In_Date >= Booking_Date));
CREATE TABLE Reservation_Room (Reservation_Room_ID INTEGER PRIMARY KEY AUTOINCREMENT, Reservation_ID INTEGER NOT NULL REFERENCES Reservation(Reservation_ID) ON DELETE CASCADE, Room_ID INTEGER NOT NULL REFERENCES Room(Room_ID), Number_Of_Guests INTEGER CHECK (Number_Of_Guests > 0), Price_Per_Night DECIMAL(10,2) CHECK (Price_Per_Night >= 0), CONSTRAINT uq_res_room UNIQUE (Reservation_ID, Room_ID));
CREATE TABLE Payment (Payment_ID INTEGER PRIMARY KEY AUTOINCREMENT, Reservation_ID INTEGER NOT NULL REFERENCES Reservation(Reservation_ID), Payment_Date DATE NOT NULL, Amount DECIMAL(10,2) CHECK (Amount > 0), Payment_Method VARCHAR(30) CHECK (Payment_Method IN ('Cash','Credit Card','Debit Card','Bank Transfer','Mobile Wallet')), Payment_Status VARCHAR(30) DEFAULT 'Pending' CHECK (Payment_Status IN ('Pending','Completed','Refunded','Failed')), Transaction_Reference VARCHAR(100));
CREATE TABLE Service_Usage (Reservation_ID INTEGER NOT NULL REFERENCES Reservation(Reservation_ID) ON DELETE CASCADE, Usage_No INTEGER NOT NULL, Service_ID INTEGER NOT NULL REFERENCES Hotel_Service(Service_ID), Usage_Date DATE, Quantity INTEGER CHECK (Quantity > 0), Unit_Price DECIMAL(10,2) CHECK (Unit_Price >= 0), PRIMARY KEY (Reservation_ID, Usage_No));`;

export const SAMPLE = `INSERT INTO Guest(First_Name,Last_Name,Email) VALUES ('Laila','Fathy','laila@example.com'),('Omar','Nabil','omar@example.com'),('Jonas','Weber','jonas@example.com'),('Farida','Adel','farida@example.com'),('Priya','Rao','priya@example.com'),('Tarek','Samir','tarek@example.com');
INSERT INTO Employee(First_Name,Last_Name,Job_Title) VALUES ('Nour','Hany','Receptionist'),('Karim','Lotfy','Front Desk Manager');
INSERT INTO Room_Type(Type_Name,Capacity,Base_Price) VALUES ('Single',1,1200),('Double',2,1900),('Twin',2,1800),('Suite',4,4200);
INSERT INTO Room(Room_Number,Floor,Status,Room_Type_ID) VALUES ('101',1,'Available',1),('102',1,'Occupied',2),('201',2,'Available',2),('202',2,'Available',3),('301',3,'Occupied',4),('302',3,'Maintenance',4);
INSERT INTO Hotel_Service(Service_Name,Unit_Price) VALUES ('Breakfast',180),('Laundry',120),('Airport transfer',450),('Spa',700);
INSERT INTO Reservation(Guest_ID,Employee_ID,Booking_Date,Check_In_Date,Check_Out_Date,Reservation_Status) VALUES (1,1,'2026-10-28','2026-11-03','2026-11-06','Checked-Out'),(2,NULL,'2026-11-10','2026-11-20','2026-11-22','Checked-Out'),(3,2,'2026-11-25','2026-12-02','2026-12-07','Checked-Out'),(4,1,'2026-12-10','2026-12-22','2026-12-27','Checked-In'),(5,NULL,'2026-12-15','2026-12-28','2026-12-30','Confirmed');
INSERT INTO Reservation_Room(Reservation_ID,Room_ID,Number_Of_Guests,Price_Per_Night) VALUES (1,2,2,1900),(2,1,1,1200),(3,5,3,4200),(4,2,2,1900),(4,5,4,4200),(5,3,2,1900);
INSERT INTO Payment(Reservation_ID,Payment_Date,Amount,Payment_Method,Payment_Status) VALUES (1,'2026-10-28',2000,'Credit Card','Completed'),(1,'2026-11-06',4600,'Cash','Completed'),(2,'2026-11-22',2400,'Mobile Wallet','Completed'),(3,'2026-12-07',23700,'Credit Card','Completed'),(4,'2026-12-10',10000,'Bank Transfer','Completed');
INSERT INTO Service_Usage VALUES (1,1,1,'2026-11-04',4,180),(1,2,2,'2026-11-05',2,120),(3,1,1,'2026-12-03',10,180),(3,2,3,'2026-12-02',2,450),(4,1,1,'2026-12-23',6,180),(4,2,4,'2026-12-24',2,700),(2,1,1,'2026-11-21',2,180);`;

// Buttons under "Ask it something": [label, query]
export const QUERIES = [
  [
    'Popular services',
    `SELECT s.Service_Name, SUM(u.Quantity) AS Times_Used,
  SUM(u.Quantity * u.Unit_Price) AS Income
FROM Service_Usage u
JOIN Hotel_Service s ON s.Service_ID = u.Service_ID
GROUP BY s.Service_Name
HAVING Times_Used > 1
ORDER BY Income DESC;`,
  ],
  [
    'Rooms never booked',
    `SELECT Room_Number, Floor, Status
FROM Room
WHERE Room_ID NOT IN
  (SELECT Room_ID FROM Reservation_Room);`,
  ],
  [
    'Reservations without payments',
    `SELECT r.Reservation_ID, g.First_Name, r.Check_In_Date
FROM Reservation r
JOIN Guest g ON g.Guest_ID = r.Guest_ID
LEFT JOIN Payment p ON p.Reservation_ID = r.Reservation_ID
WHERE p.Payment_ID IS NULL;`,
  ],
  [
    'Monthly revenue',
    `SELECT strftime('%Y-%m', Payment_Date) AS Month,
  COUNT(*) AS Payments, SUM(Amount) AS Revenue
FROM Payment
WHERE Payment_Status = 'Completed'
GROUP BY Month;`,
  ],
  [
    'Rooms occupied on 25 December',
    `SELECT m.Room_Number, t.Type_Name, g.First_Name AS Guest
FROM Reservation r
JOIN Reservation_Room x ON x.Reservation_ID = r.Reservation_ID
JOIN Room m ON m.Room_ID = x.Room_ID
JOIN Room_Type t ON t.Room_Type_ID = m.Room_Type_ID
JOIN Guest g ON g.Guest_ID = r.Guest_ID
WHERE '2026-12-25' >= r.Check_In_Date
  AND '2026-12-25' < r.Check_Out_Date;`,
  ],
];

// Buttons under "Try to save bad data"
export const BAD_QUERIES = [
  [
    'Check out before check in',
    `INSERT INTO Reservation
  (Guest_ID, Booking_Date, Check_In_Date, Check_Out_Date)
VALUES (1, '2026-12-20', '2026-12-28', '2026-12-26');`,
  ],
  [
    "A guest who doesn't exist",
    `INSERT INTO Reservation
  (Guest_ID, Booking_Date, Check_In_Date, Check_Out_Date)
VALUES (999, '2026-12-20', '2026-12-26', '2026-12-28');`,
  ],
  [
    'The same room twice',
    `INSERT INTO Reservation_Room
  (Reservation_ID, Room_ID, Number_Of_Guests)
VALUES (4, 2, 1);`,
  ],
  [
    'A payment of zero',
    `INSERT INTO Payment
  (Reservation_ID, Payment_Date, Amount, Payment_Method)
VALUES (5, '2026-12-25', 0, 'Cash');`,
  ],
];

// Columns of each table
export const COLUMNS = {
  Guest: 'Guest_ID, First_Name, Last_Name, Phone, Email, National_ID, Address',
  Employee: 'Employee_ID, First_Name, Last_Name, Job_Title, Email, Phone, Hire_Date',
  Room_Type: 'Room_Type_ID, Type_Name, Description, Capacity, Base_Price',
  Reservation: 'Reservation_ID, Guest_ID, Employee_ID, Booking_Date, Check_In_Date, Check_Out_Date, Reservation_Status',
  Reservation_Room: 'Reservation_Room_ID, Reservation_ID, Room_ID, Number_Of_Guests, Price_Per_Night',
  Room: 'Room_ID, Room_Number, Floor, Status, Room_Type_ID',
  Payment: 'Payment_ID, Reservation_ID, Payment_Date, Amount, Payment_Method, Payment_Status, Transaction_Reference',
  Service_Usage: 'Reservation_ID, Usage_No, Service_ID, Usage_Date, Quantity, Unit_Price',
  Hotel_Service: 'Service_ID, Service_Name, Description, Unit_Price',
};
