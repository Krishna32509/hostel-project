-- ============================================================
--  seed.sql  –  Sample data for Hostel Management System
--  Run AFTER schema.sql
-- ============================================================
SET search_path = hostel;

-- ──────────────────────────────────────────────
--  DEPARTMENTS
-- ──────────────────────────────────────────────
INSERT INTO Department (dept_code, dept_name) VALUES
('CSE',  'Computer Science & Engineering'),
('ECE',  'Electronics & Communication Engineering'),
('ME',   'Mechanical Engineering'),
('CE',   'Civil Engineering'),
('CHE',  'Chemical Engineering'),
('EE',   'Electrical Engineering'),
('BIO',  'Biotechnology'),
('MCA',  'Master of Computer Applications');

-- ──────────────────────────────────────────────
--  HOSTELS
-- ──────────────────────────────────────────────
INSERT INTO Hostel (hostel_name, hostel_type, total_capacity, warden_name, contact_no) VALUES
('A Block',               'M', 120, 'Dr. Ramesh Gupta',    '9876501001'),
('B Block',               'M', 120, 'Prof. Sunil Arora',   '9876501002'),
('C Block',               'M', 100, 'Dr. Pankaj Sharma',   '9876501003'),
('Kalpana Chawla Bhawan', 'F', 120, 'Dr. Neelam Verma',    '9876501004'),
('Kasturba Bhawan',       'F', 100, 'Prof. Sunita Singh',  '9876501005');

-- ──────────────────────────────────────────────
--  ROOMS  (3 hostels × ~8 rooms sample; adjust as needed)
-- ──────────────────────────────────────────────

-- A Block (hostel_id=1, Male, capacity 2 per room)
INSERT INTO Room (hostel_id, room_number, floor_no, capacity, occupancy, room_status) VALUES
(1,'A-101',1,2,0,'Available'),(1,'A-102',1,2,0,'Available'),(1,'A-103',1,2,0,'Available'),
(1,'A-104',1,2,0,'Available'),(1,'A-201',2,2,0,'Available'),(1,'A-202',2,2,0,'Available'),
(1,'A-203',2,2,0,'Available'),(1,'A-204',2,2,0,'Available'),(1,'A-301',3,2,0,'Available'),
(1,'A-302',3,2,0,'Available'),(1,'A-303',3,2,0,'Available'),(1,'A-304',3,2,0,'Available'),
(1,'A-401',4,2,0,'Available'),(1,'A-402',4,2,0,'Available'),(1,'A-403',4,2,0,'Available'),
(1,'A-404',4,2,0,'Available'),(1,'A-501',5,2,0,'Available'),(1,'A-502',5,2,0,'Available'),
(1,'A-503',5,2,0,'Available'),(1,'A-504',5,2,0,'Available'),
-- maintenance rooms
(1,'A-105',1,2,0,'Under Maintenance'),(1,'A-205',2,2,0,'Under Maintenance');

-- B Block (hostel_id=2, Male, capacity 2 per room)
INSERT INTO Room (hostel_id, room_number, floor_no, capacity, occupancy, room_status) VALUES
(2,'B-101',1,2,0,'Available'),(2,'B-102',1,2,0,'Available'),(2,'B-103',1,2,0,'Available'),
(2,'B-104',1,2,0,'Available'),(2,'B-201',2,2,0,'Available'),(2,'B-202',2,2,0,'Available'),
(2,'B-203',2,2,0,'Available'),(2,'B-204',2,2,0,'Available'),(2,'B-301',3,2,0,'Available'),
(2,'B-302',3,2,0,'Available'),(2,'B-303',3,2,0,'Available'),(2,'B-304',3,2,0,'Available'),
(2,'B-401',4,2,0,'Available'),(2,'B-402',4,2,0,'Available'),(2,'B-403',4,2,0,'Available'),
(2,'B-404',4,2,0,'Available'),(2,'B-501',5,2,0,'Available'),(2,'B-502',5,2,0,'Available'),
(2,'B-503',5,2,0,'Available'),(2,'B-504',5,2,0,'Available');

-- C Block (hostel_id=3, Male, capacity 2)
INSERT INTO Room (hostel_id, room_number, floor_no, capacity, occupancy, room_status) VALUES
(3,'C-101',1,2,0,'Available'),(3,'C-102',1,2,0,'Available'),(3,'C-103',1,2,0,'Available'),
(3,'C-104',1,2,0,'Available'),(3,'C-201',2,2,0,'Available'),(3,'C-202',2,2,0,'Available'),
(3,'C-203',2,2,0,'Available'),(3,'C-204',2,2,0,'Available'),(3,'C-301',3,2,0,'Available'),
(3,'C-302',3,2,0,'Available'),(3,'C-303',3,2,0,'Available'),(3,'C-304',3,2,0,'Available');

-- Kalpana Chawla Bhawan (hostel_id=4, Female, capacity 2)
INSERT INTO Room (hostel_id, room_number, floor_no, capacity, occupancy, room_status) VALUES
(4,'KC-101',1,2,0,'Available'),(4,'KC-102',1,2,0,'Available'),(4,'KC-103',1,2,0,'Available'),
(4,'KC-104',1,2,0,'Available'),(4,'KC-201',2,2,0,'Available'),(4,'KC-202',2,2,0,'Available'),
(4,'KC-203',2,2,0,'Available'),(4,'KC-204',2,2,0,'Available'),(4,'KC-301',3,2,0,'Available'),
(4,'KC-302',3,2,0,'Available'),(4,'KC-303',3,2,0,'Available'),(4,'KC-304',3,2,0,'Available'),
(4,'KC-401',4,2,0,'Available'),(4,'KC-402',4,2,0,'Available'),(4,'KC-403',4,2,0,'Available'),
(4,'KC-404',4,2,0,'Available'),(4,'KC-501',5,2,0,'Available'),(4,'KC-502',5,2,0,'Available'),
(4,'KC-503',5,2,0,'Available'),(4,'KC-504',5,2,0,'Available');

-- Kasturba Bhawan (hostel_id=5, Female, capacity 2)
INSERT INTO Room (hostel_id, room_number, floor_no, capacity, occupancy, room_status) VALUES
(5,'KB-101',1,2,0,'Available'),(5,'KB-102',1,2,0,'Available'),(5,'KB-103',1,2,0,'Available'),
(5,'KB-104',1,2,0,'Available'),(5,'KB-201',2,2,0,'Available'),(5,'KB-202',2,2,0,'Available'),
(5,'KB-203',2,2,0,'Available'),(5,'KB-204',2,2,0,'Available'),(5,'KB-301',3,2,0,'Available'),
(5,'KB-302',3,2,0,'Available'),(5,'KB-303',3,2,0,'Available'),(5,'KB-304',3,2,0,'Available');

-- ──────────────────────────────────────────────
--  STAFF
-- ──────────────────────────────────────────────
INSERT INTO Staff (full_name, role, hostel_id, contact_no, is_available) VALUES
('Mohan Lal',      'Electrician', 1, '9812300001', TRUE),
('Suresh Kumar',   'Plumber',     1, '9812300002', TRUE),
('Rajiv Thakur',   'Carpenter',   2, '9812300003', TRUE),
('Amit Yadav',     'Electrician', 2, '9812300004', TRUE),
('Deepak Singh',   'Plumber',     3, '9812300005', TRUE),
('Priya Mehra',    'Cleaner',     4, '9812300006', TRUE),
('Sunita Devi',    'Electrician', 4, '9812300007', TRUE),
('Kavita Sharma',  'Plumber',     5, '9812300008', TRUE),
('Harish Pandey',  'Network',     1, '9812300009', TRUE),
('Vikas Mehta',    'Other',       2, '9812300010', FALSE);

-- ──────────────────────────────────────────────
--  STUDENTS  (30 male + 20 female)
--  Mother names deliberately span A–Z for allocation demo
-- ──────────────────────────────────────────────
INSERT INTO Student
  (student_id, full_name, father_name, mother_name, gender,
   dept_code, study_year, cgpa, contact_no, email, dob) VALUES
-- MALE STUDENTS (will go to A/B/C block)
('1024031113','Gautam Bandil',      'Ramesh Bandil',    'Anita Bandil',      'M','CSE',2,8.72,'9988001001','gautam@thapar.edu',         '2005-03-14'),
('1024030157','Bhavkaran Raj Singh','Gurjeet Singh',     'Harpreet Kaur',     'M','CSE',2,8.45,'9988001002','bhavkaran@thapar.edu',       '2005-07-22'),
('1024030043','Krishna Suneja',     'Vijay Suneja',      'Meena Suneja',      'M','CSE',2,9.10,'9988001003','krishna@thapar.edu',         '2005-01-05'),
('1024031201','Arjun Mehta',        'Deepak Mehta',      'Babita Mehta',      'M','ECE',2,7.85,'9988001004','arjun.m@thapar.edu',         '2005-05-17'),
('1024031202','Sahil Kapoor',       'Ravi Kapoor',       'Geeta Kapoor',      'M','ME', 2,8.00,'9988001005','sahil.k@thapar.edu',         '2005-09-30'),
('1024031203','Nitin Sharma',       'Suresh Sharma',     'Kamla Sharma',      'M','EE', 2,7.60,'9988001006','nitin.s@thapar.edu',         '2005-11-11'),
('1024031204','Rohan Verma',        'Pankaj Verma',      'Lalita Verma',      'M','CE', 2,8.25,'9988001007','rohan.v@thapar.edu',         '2005-02-28'),
('1024031205','Tarun Gupta',        'Anil Gupta',        'Nirmala Gupta',     'M','CSE',2,9.05,'9988001008','tarun.g@thapar.edu',         '2005-06-19'),
('1024031206','Pranav Joshi',       'Sanjay Joshi',      'Priya Joshi',       'M','ECE',2,8.90,'9988001009','pranav.j@thapar.edu',        '2005-08-03'),
('1024031207','Devraj Yadav',       'Mahesh Yadav',      'Savita Yadav',      'M','ME', 2,7.40,'9988001010','devraj.y@thapar.edu',        '2005-04-25'),
('1024031208','Harsh Agarwal',      'Sunil Agarwal',     'Uma Agarwal',       'M','CSE',2,8.55,'9988001011','harsh.a@thapar.edu',         '2005-12-07'),
('1024031209','Chirag Bhatia',      'Rajesh Bhatia',     'Vandana Bhatia',    'M','EE', 2,7.95,'9988001012','chirag.b@thapar.edu',        '2006-01-14'),
('1024031210','Varun Malhotra',     'Prem Malhotra',     'Wanjiku Malhotra',  'M','CE', 2,8.10,'9988001013','varun.m@thapar.edu',         '2005-03-21'),
('1024031211','Karan Chopra',       'Ashok Chopra',      'Xenia Chopra',      'M','CHE',2,7.70,'9988001014','karan.c@thapar.edu',         '2005-07-09'),
('1024031212','Siddharth Nair',     'Mohan Nair',        'Yamuna Nair',       'M','BIO',2,8.35,'9988001015','siddharth.n@thapar.edu',     '2005-10-16'),
('1024031213','Aditya Pandey',      'Vivek Pandey',      'Zara Pandey',       'M','CSE',2,9.20,'9988001016','aditya.p@thapar.edu',        '2005-05-01'),
('1024031214','Manish Tiwari',      'Rajiv Tiwari',      'Asha Tiwari',       'M','ECE',2,8.65,'9988001017','manish.t@thapar.edu',        '2005-09-18'),
('1024031215','Rohit Saxena',       'Dinesh Saxena',     'Durga Saxena',      'M','ME', 2,7.50,'9988001018','rohit.s@thapar.edu',         '2005-11-27'),
('1024031216','Ankit Rawat',        'Hemant Rawat',      'Indu Rawat',        'M','CE', 2,8.80,'9988001019','ankit.r@thapar.edu',         '2005-02-14'),
('1024031217','Sumit Dhingra',      'Naresh Dhingra',    'Jyoti Dhingra',     'M','CSE',2,7.30,'9988001020','sumit.d@thapar.edu',         '2005-06-06'),
('1024031218','Parth Khanna',       'Sanjeev Khanna',    'Asha Khanna',       'M','EE', 2,8.45,'9988001021','parth.k@thapar.edu',         '2005-08-23'),
('1024031219','Nikhil Bajaj',       'Manoj Bajaj',       'Reena Bajaj',       'M','ECE',2,9.00,'9988001022','nikhil.b@thapar.edu',        '2005-04-11'),
('1024031220','Shubham Jain',       'Navin Jain',        'Seema Jain',        'M','CHE',2,7.80,'9988001023','shubham.j@thapar.edu',       '2005-12-29'),
('1024031221','Vishal Garg',        'Sushil Garg',       'Taruna Garg',       'M','BIO',2,8.15,'9988001024','vishal.g@thapar.edu',        '2005-03-08'),
('1024031222','Pulkit Sood',        'Rajeev Sood',       'Uma Sood',          'M','CSE',2,7.65,'9988001025','pulkit.s@thapar.edu',        '2005-07-15'),
('1024031223','Abhishek Mishra',    'Alok Mishra',       'Vinita Mishra',     'M','ME', 2,8.90,'9988001026','abhishek.m@thapar.edu',      '2005-10-02'),
('1024031224','Gaurav Patel',       'Hemraj Patel',      'Wini Patel',        'M','CE', 2,7.25,'9988001027','gaurav.p@thapar.edu',        '2005-01-19'),
('1024031225','Akash Bahl',         'Suresh Bahl',       'Nisha Bahl',        'M','ECE',2,8.60,'9988001028','akash.b@thapar.edu',         '2005-05-26'),
('1024031226','Deepak Chawla',      'Vinod Chawla',      'Pallavi Chawla',    'M','CSE',2,9.15,'9988001029','deepak.c@thapar.edu',        '2005-09-13'),
('1024031227','Rahul Bansal',       'Arun Bansal',       'Quratulain Bansal', 'M','EE', 2,8.30,'9988001030','rahul.b@thapar.edu',         '2005-11-04'),
-- FEMALE STUDENTS (will go to KC/KB block)
('1024032001','Priya Sharma',       'Ramesh Sharma',     'Asha Sharma',       'F','CSE',2,9.25,'9988002001','priya.sh@thapar.edu',        '2005-04-12'),
('1024032002','Neha Singh',         'Gurpreet Singh',    'Balvinder Kaur',    'F','ECE',2,8.70,'9988002002','neha.si@thapar.edu',         '2005-08-20'),
('1024032003','Simran Kaur',        'Harjinder Singh',   'Charanjit Kaur',    'F','ME', 2,7.90,'9988002003','simran.k@thapar.edu',        '2005-12-05'),
('1024032004','Anjali Gupta',       'Sanjay Gupta',      'Deepmala Gupta',    'F','EE', 2,8.40,'9988002004','anjali.g@thapar.edu',        '2005-03-27'),
('1024032005','Riya Jain',          'Pramod Jain',       'Ekta Jain',         'F','CE', 2,9.05,'9988002005','riya.j@thapar.edu',          '2005-07-14'),
('1024032006','Pooja Verma',        'Ashok Verma',       'Fatima Verma',      'F','CHE',2,7.60,'9988002006','pooja.v@thapar.edu',         '2005-11-01'),
('1024032007','Sakshi Arora',       'Vinay Arora',       'Gurpreet Arora',    'F','BIO',2,8.85,'9988002007','sakshi.a@thapar.edu',        '2005-02-18'),
('1024032008','Divya Yadav',        'Rakesh Yadav',      'Hema Yadav',        'F','CSE',2,8.20,'9988002008','divya.y@thapar.edu',         '2005-06-09'),
('1024032009','Nidhi Agarwal',      'Mukesh Agarwal',    'Indira Agarwal',    'F','ECE',2,7.75,'9988002009','nidhi.a@thapar.edu',         '2005-10-26'),
('1024032010','Shruti Malhotra',    'Piyush Malhotra',   'Jyotsna Malhotra',  'F','ME', 2,9.10,'9988002010','shruti.m@thapar.edu',        '2005-04-03'),
('1024032011','Kritika Bansal',     'Neeraj Bansal',     'Kavita Bansal',     'F','CSE',2,8.55,'9988002011','kritika.b@thapar.edu',       '2005-08-17'),
('1024032012','Megha Chopra',       'Lalit Chopra',      'Lata Chopra',       'F','EE', 2,7.45,'9988002012','megha.c@thapar.edu',         '2005-12-22'),
('1024032013','Tanvi Nair',         'Suresh Nair',       'Meera Nair',        'F','CE', 2,8.95,'9988002013','tanvi.n@thapar.edu',         '2005-03-15'),
('1024032014','Saloni Pandey',      'Umesh Pandey',      'Nandita Pandey',    'F','CHE',2,8.30,'9988002014','saloni.p@thapar.edu',        '2005-07-31'),
('1024032015','Isha Mishra',        'Girish Mishra',     'Omvati Mishra',     'F','BIO',2,7.85,'9988002015','isha.m@thapar.edu',          '2005-11-19'),
('1024032016','Aashna Rawat',       'Devendra Rawat',    'Prabha Rawat',      'F','CSE',2,9.30,'9988002016','aashna.r@thapar.edu',        '2005-02-07'),
('1024032017','Mansi Khanna',       'Sanjiv Khanna',     'Queenie Khanna',    'F','ECE',2,8.10,'9988002017','mansi.k@thapar.edu',         '2005-06-24'),
('1024032018','Zara Khan',          'Imran Khan',        'Rukhsar Khan',      'F','ME', 2,7.55,'9988002018','zara.kh@thapar.edu',         '2005-10-11'),
('1024032019','Bhavna Dhingra',     'Rajiv Dhingra',     'Sunita Dhingra',    'F','EE', 2,8.65,'9988002019','bhavna.d@thapar.edu',        '2005-04-28'),
('1024032020','Harleen Bajaj',      'Tejinder Bajaj',    'Uma Bajaj',         'F','CSE',2,9.00,'9988002020','harleen.b@thapar.edu',       '2005-08-14');

-- ──────────────────────────────────────────────
--  SAMPLE PRE-EXISTING COMPLAINTS (before allocation)
--  (room-level complaints by students already present)
-- ──────────────────────────────────────────────
-- (We'll insert complaints after the allocation procedure runs in procedures.sql)

-- ══════════════════════════════════════════════
--  END OF seed.sql
-- ══════════════════════════════════════════════
