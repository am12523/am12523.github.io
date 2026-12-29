-- 20 of the 31 tables in the full design (see DESIGN.md): everything the two
-- analyses need, plus the tables those refer to.

-- Stores and staff
-- Specialized roles (Manager, Floor_Staff, Inspector) share the Employee key, so one
-- person can hold several.
CREATE TABLE Store (
  Store_Number INT PRIMARY KEY,
  Store_Name   VARCHAR(60) NOT NULL,
  Street       VARCHAR(80) NOT NULL,
  City         VARCHAR(40) NOT NULL,
  State        CHAR(2)     NOT NULL,
  Zip          CHAR(5)     NOT NULL,
  Phone        VARCHAR(15) NOT NULL,
  Manager_ID   INT         NULL UNIQUE
);

CREATE TABLE Employee (
  Employee_ID  INT PRIMARY KEY,
  First_Name   VARCHAR(40) NOT NULL,
  Last_Name    VARCHAR(40) NOT NULL,
  Email        VARCHAR(80) NOT NULL UNIQUE,
  Phone        VARCHAR(15),
  Hire_Date    DATE        NOT NULL,
  Pay_Rate     DECIMAL(8,2) NOT NULL,
  Store_Number INT         NOT NULL,
  FOREIGN KEY (Store_Number) REFERENCES Store(Store_Number)
);

CREATE TABLE Manager (
  Employee_ID INT PRIMARY KEY,
  Management_Start_Date DATE NOT NULL,
  FOREIGN KEY (Employee_ID) REFERENCES Employee(Employee_ID)
);

-- Added afterwards because Store and Manager refer to each other.

CREATE TABLE Floor_Staff (
  Employee_ID INT PRIMARY KEY,
  Shift VARCHAR(10),
  FOREIGN KEY (Employee_ID) REFERENCES Employee(Employee_ID)
);

CREATE TABLE Inspector (
  Employee_ID INT PRIMARY KEY,
  Certification_Level VARCHAR(20),
  FOREIGN KEY (Employee_ID) REFERENCES Employee(Employee_ID)
);

-- Customers
-- Same idea: the same person can buy, rent and consign.
CREATE TABLE Customer (
  Customer_ID INT PRIMARY KEY,
  First_Name  VARCHAR(40) NOT NULL,
  Last_Name   VARCHAR(40) NOT NULL,
  Street      VARCHAR(80),
  City        VARCHAR(40),
  State       CHAR(2),
  Zip         CHAR(5)
);

CREATE TABLE Retail_Customer (
  Customer_ID INT PRIMARY KEY,
  Loyalty_Member BOOLEAN NOT NULL,
  FOREIGN KEY (Customer_ID) REFERENCES Customer(Customer_ID)
);

CREATE TABLE Rental_Customer (
  Customer_ID INT PRIMARY KEY,
  ID_Verified     BOOLEAN NOT NULL,
  Deposit_On_File BOOLEAN NOT NULL,
  FOREIGN KEY (Customer_ID) REFERENCES Customer(Customer_ID)
);

CREATE TABLE Consignor (
  Customer_ID INT PRIMARY KEY,
  Payout_Method    VARCHAR(20) NOT NULL,
  Tax_Form_On_File BOOLEAN     NOT NULL,
  FOREIGN KEY (Customer_ID) REFERENCES Customer(Customer_ID)
);

-- Consignment
CREATE TABLE Consignor_Agreement (
  Agreement_ID    INT PRIMARY KEY,
  Agreement_Date  DATE NOT NULL,
  Expiration_Date DATE,
  Commission_Rate DECIMAL(4,2) NOT NULL,  -- the store's share of the sale price
  Consignor_ID    INT NOT NULL,
  FOREIGN KEY (Consignor_ID) REFERENCES Consignor(Customer_ID)
);

CREATE TABLE Consignor_Payout (
  Payout_ID     INT PRIMARY KEY,
  Payout_Date   DATE NOT NULL,
  Payout_Amount DECIMAL(8,2) NOT NULL,
  Payout_Method VARCHAR(20) NOT NULL,
  Consignor_ID  INT NOT NULL,
  FOREIGN KEY (Consignor_ID) REFERENCES Consignor(Customer_ID)
);

-- Intake and items
-- Each vintage piece is one of a kind, so an Item row is a physical object, not a product line.
CREATE TABLE Intake (
  Intake_ID    INT PRIMARY KEY,
  Intake_Date  DATE NOT NULL,
  Intake_Type  VARCHAR(15) NOT NULL,
  Customer_ID  INT NOT NULL,
  Inspector_ID INT NOT NULL,
  FOREIGN KEY (Customer_ID)  REFERENCES Customer(Customer_ID),
  FOREIGN KEY (Inspector_ID) REFERENCES Inspector(Employee_ID)
);

CREATE TABLE Item (
  Item_ID   INT PRIMARY KEY,
  Item_Name VARCHAR(80) NOT NULL,
  Brand     VARCHAR(40),
  Color     VARCHAR(20),
  Size      VARCHAR(10),
  Item_Type VARCHAR(15) NOT NULL,
  Era       VARCHAR(10),
  Style     VARCHAR(20)
);

CREATE TABLE Inventory_Item (
  Item_ID       INT PRIMARY KEY,
  Initial_Price DECIMAL(8,2) NOT NULL,
  Listed_Price  DECIMAL(8,2) NOT NULL,
  Status        VARCHAR(15)  NOT NULL,
  Intake_ID     INT NOT NULL,
  Agreement_ID  INT NULL,
  FOREIGN KEY (Item_ID)      REFERENCES Item(Item_ID),
  FOREIGN KEY (Intake_ID)    REFERENCES Intake(Intake_ID),
  FOREIGN KEY (Agreement_ID) REFERENCES Consignor_Agreement(Agreement_ID)
);

CREATE TABLE Clothing (
  Item_ID      INT PRIMARY KEY,
  Garment_Type VARCHAR(20) NOT NULL,
  Fabric       VARCHAR(20),
  FOREIGN KEY (Item_ID) REFERENCES Inventory_Item(Item_ID)
);

CREATE TABLE Tags (
  Item_ID          INT,
  Manager_ID       INT NOT NULL,
  Tag_Color        VARCHAR(10),
  Discount_Percent INT NOT NULL,
  PRIMARY KEY (Item_ID, Manager_ID),
  FOREIGN KEY (Item_ID)    REFERENCES Inventory_Item(Item_ID),
  FOREIGN KEY (Manager_ID) REFERENCES Manager(Employee_ID)
);

CREATE TABLE Stocks (
  Store_Number INT,
  Item_ID      INT,
  Date_Stocked DATE NOT NULL,
  PRIMARY KEY (Store_Number, Item_ID),
  FOREIGN KEY (Store_Number) REFERENCES Store(Store_Number),
  FOREIGN KEY (Item_ID)      REFERENCES Inventory_Item(Item_ID)
);

-- Sales and rentals
CREATE TABLE Sale (
  Sale_ID        INT PRIMARY KEY,
  Sale_Date      DATE NOT NULL,
  Payment_Method VARCHAR(15) NOT NULL,
  Total_Amount   DECIMAL(8,2) NOT NULL,
  Customer_ID    INT NOT NULL,
  Floor_Staff_ID INT NOT NULL,
  FOREIGN KEY (Customer_ID)    REFERENCES Retail_Customer(Customer_ID),
  FOREIGN KEY (Floor_Staff_ID) REFERENCES Floor_Staff(Employee_ID)
);

CREATE TABLE Sale_Line_Item (
  Sale_ID     INT,
  Line_Number INT,
  Item_ID     INT NOT NULL UNIQUE,         -- a one-of-a-kind piece sells once
  Sale_Price  DECIMAL(8,2) NOT NULL,
  Payout_ID   INT NULL,
  PRIMARY KEY (Sale_ID, Line_Number),
  FOREIGN KEY (Sale_ID)   REFERENCES Sale(Sale_ID),
  FOREIGN KEY (Item_ID)   REFERENCES Inventory_Item(Item_ID),
  FOREIGN KEY (Payout_ID) REFERENCES Consignor_Payout(Payout_ID)
);

CREATE TABLE Rents (
  Customer_ID    INT,
  Item_ID        INT,
  Rental_Date    DATE,
  Due_Date       DATE NOT NULL,
  Return_Date    DATE,
  Rental_Rate    DECIMAL(8,2) NOT NULL,
  Deposit_Amount DECIMAL(8,2),
  PRIMARY KEY (Customer_ID, Item_ID, Rental_Date),
  FOREIGN KEY (Customer_ID) REFERENCES Rental_Customer(Customer_ID),
  FOREIGN KEY (Item_ID)     REFERENCES Inventory_Item(Item_ID)
);
-- Made-up customers, staff and stock for two stores.

INSERT INTO Store (Store_Number, Store_Name, Street, City, State, Zip, Phone, Manager_ID) VALUES
  (1, 'Homewrecked Vintage Oakland', '4021 Telegraph Ave', 'Oakland', 'CA', '94609', '510-555-0141', NULL),
  (2, 'Homewrecked Vintage Berkeley', '2516 Shattuck Ave', 'Berkeley', 'CA', '94704', '510-555-0187', NULL);

INSERT INTO Employee (Employee_ID, First_Name, Last_Name, Email, Phone, Hire_Date, Pay_Rate, Store_Number) VALUES
  (1, 'Maya', 'Nguyen', 'maya.nguyen@homewreckedvintage.com', '510-555-6399', '2019-06-30', 33.53, 1),
  (2, 'Daniel', 'Okafor', 'daniel.okafor@homewreckedvintage.com', '510-555-4891', '2020-02-12', 34.44, 2),
  (3, 'Priya', 'Patel', 'priya.patel@homewreckedvintage.com', '510-555-9907', '2019-12-16', 24.49, 1),
  (4, 'Marcus', 'Rivera', 'marcus.rivera@homewreckedvintage.com', '510-555-1511', '2023-03-21', 21.72, 2),
  (5, 'Elena', 'Kim', 'elena.kim@homewreckedvintage.com', '510-555-3965', '2020-04-14', 33.38, 1),
  (6, 'Kevin', 'Johnson', 'kevin.johnson@homewreckedvintage.com', '510-555-9209', '2021-11-22', 24.26, 2),
  (7, 'Sofia', 'Garcia', 'sofia.garcia@homewreckedvintage.com', '510-555-8101', '2024-02-01', 25.68, 1),
  (8, 'Jordan', 'Chen', 'jordan.chen@homewreckedvintage.com', '510-555-8235', '2024-11-04', 20.65, 2),
  (9, 'Aisha', 'Thompson', 'aisha.thompson@homewreckedvintage.com', '510-555-3162', '2023-08-08', 21.17, 1),
  (10, 'Tomas', 'Alvarez', 'tomas.alvarez@homewreckedvintage.com', '510-555-8834', '2022-01-10', 25.62, 2),
  (11, 'Hannah', 'Brooks', 'hannah.brooks@homewreckedvintage.com', '510-555-9484', '2022-08-29', 21.36, 1),
  (12, 'Wei', 'Hassan', 'wei.hassan@homewreckedvintage.com', '510-555-6172', '2021-06-05', 20.66, 2),
  (13, 'Grace', 'Morales', 'grace.morales@homewreckedvintage.com', '510-555-4790', '2019-07-31', 19.86, 1),
  (14, 'Luis', 'Lee', 'luis.lee@homewreckedvintage.com', '510-555-5205', '2023-09-07', 25.19, 2),
  (15, 'Nadia', 'Kowalski', 'nadia.kowalski@homewreckedvintage.com', '510-555-3755', '2019-03-28', 26.41, 1),
  (16, 'Ethan', 'Bennett', 'ethan.bennett@homewreckedvintage.com', '510-555-7140', '2023-01-26', 19.6, 2),
  (17, 'Camila', 'Santos', 'camila.santos@homewreckedvintage.com', '510-555-6665', '2024-09-13', 24.24, 1),
  (18, 'Ryan', 'Wright', 'ryan.wright@homewreckedvintage.com', '510-555-1496', '2024-12-10', 20.66, 2),
  (19, 'Fatima', 'Yamamoto', 'fatima.yamamoto@homewreckedvintage.com', '510-555-9130', '2021-09-20', 25.3, 1),
  (20, 'Owen', 'Diaz', 'owen.diaz@homewreckedvintage.com', '510-555-6466', '2024-10-04', 26.89, 2),
  (21, 'Julia', 'Foster', 'julia.foster@homewreckedvintage.com', '510-555-5781', '2020-10-20', 21.93, 1),
  (22, 'Andre', 'Mendoza', 'andre.mendoza@homewreckedvintage.com', '510-555-9857', '2020-02-10', 21.72, 2),
  (23, 'Mei', 'Park', 'mei.park@homewreckedvintage.com', '510-555-1709', '2022-10-12', 25.65, 1),
  (24, 'Samuel', 'Reyes', 'samuel.reyes@homewreckedvintage.com', '510-555-9459', '2022-10-18', 19.76, 2),
  (25, 'Leah', 'Coleman', 'leah.coleman@homewreckedvintage.com', '510-555-5734', '2019-12-30', 21.3, 1);

INSERT INTO Manager (Employee_ID, Management_Start_Date) VALUES
  (1, '2021-03-01'),
  (2, '2022-06-15'),
  (5, '2024-02-01');

UPDATE Store SET Manager_ID = 1 WHERE Store_Number = 1;
UPDATE Store SET Manager_ID = 2 WHERE Store_Number = 2;

INSERT INTO Floor_Staff (Employee_ID, Shift) VALUES
  (3, 'Morning'),
  (6, 'Afternoon'),
  (8, 'Weekend'),
  (10, 'Morning'),
  (12, 'Afternoon'),
  (13, 'Weekend'),
  (14, 'Morning'),
  (15, 'Afternoon'),
  (16, 'Weekend'),
  (17, 'Morning');

INSERT INTO Inspector (Employee_ID, Certification_Level) VALUES
  (7, 'Senior'),
  (9, 'Lead'),
  (11, 'Associate'),
  (12, 'Associate'),
  (13, 'Senior');

INSERT INTO Customer (Customer_ID, First_Name, Last_Name, Street, City, State, Zip) VALUES
  (23, 'Lina', 'Walsh', '3345 Piedmont Ave', 'Oakland', 'CA', '94609'),
  (36, 'Julia', 'Kim', '3542 Ashby Ave', 'Oakland', 'CA', '94610'),
  (44, 'Fatima', 'Bennett', '1855 Piedmont Ave', 'Oakland', 'CA', '94609'),
  (51, 'Andre', 'Kowalski', '1790 Grand Ave', 'Berkeley', 'CA', '94703'),
  (58, 'Jordan', 'Lopez', '6133 San Pablo Ave', 'Berkeley', 'CA', '94703'),
  (63, 'Imani', 'Brooks', '3903 Piedmont Ave', 'Albany', 'CA', '94706'),
  (72, 'Theo', 'Nguyen', '5494 Valencia St', 'Berkeley', 'CA', '94705'),
  (79, 'Ethan', 'Santos', '2328 Valencia St', 'Albany', 'CA', '94706'),
  (85, 'Nadia', 'Diaz', '2233 College Ave', 'Berkeley', 'CA', '94705'),
  (97, 'Amara', 'Adeyemi', '3102 Grand Ave', 'Berkeley', 'CA', '94703'),
  (104, 'Caleb', 'Fischer', '6065 San Pablo Ave', 'San Francisco', 'CA', '94110'),
  (112, 'Yuki', 'Tanaka', '5320 College Ave', 'Berkeley', 'CA', '94705'),
  (118, 'Gabriel', 'Castillo', '6402 Solano Ave', 'Emeryville', 'CA', '94608'),
  (127, 'Serena', 'Grant', '3048 Ashby Ave', 'Oakland', 'CA', '94610'),
  (133, 'Victor', 'Novak', '6860 Piedmont Ave', 'Alameda', 'CA', '94501'),
  (142, 'Hana', 'Ali', '5600 College Ave', 'Emeryville', 'CA', '94608'),
  (151, 'Malik', 'Hughes', '3894 San Pablo Ave', 'Berkeley', 'CA', '94703'),
  (160, 'Olivia', 'Bauer', '5497 Solano Ave', 'Oakland', 'CA', '94609'),
  (166, 'Rafael', 'Silva', '5166 Piedmont Ave', 'Alameda', 'CA', '94501'),
  (172, 'Ingrid', 'Ward', '1543 Piedmont Ave', 'Emeryville', 'CA', '94608'),
  (188, 'Lucas', 'Cruz', '1278 Grand Ave', 'Albany', 'CA', '94706'),
  (195, 'Rosa', 'Moreno', '2304 College Ave', 'Albany', 'CA', '94706'),
  (204, 'Isaac', 'Huang', '968 Park St', 'San Francisco', 'CA', '94110'),
  (208, 'Chloe', 'Ortiz', '5950 Lakeshore Ave', 'Emeryville', 'CA', '94608'),
  (219, 'Diego', 'Ramirez', '2176 Lakeshore Ave', 'Berkeley', 'CA', '94703'),
  (226, 'Leah', 'Murphy', '2411 College Ave', 'Berkeley', 'CA', '94703'),
  (231, 'Samuel', 'Singh', '1501 Piedmont Ave', 'San Francisco', 'CA', '94110'),
  (240, 'Mei', 'Lin', '867 San Pablo Ave', 'Oakland', 'CA', '94610'),
  (247, 'Nathan', 'Wong', '4623 Solano Ave', 'Berkeley', 'CA', '94705'),
  (255, 'Gloria', 'Haddad', '3940 Lakeshore Ave', 'Berkeley', 'CA', '94705');

INSERT INTO Retail_Customer (Customer_ID, Loyalty_Member) VALUES
  (23, TRUE),
  (36, TRUE),
  (44, TRUE),
  (51, TRUE),
  (58, FALSE),
  (63, TRUE),
  (72, FALSE),
  (79, FALSE),
  (85, TRUE),
  (104, TRUE),
  (112, TRUE),
  (127, FALSE),
  (133, FALSE),
  (151, FALSE),
  (160, FALSE),
  (204, TRUE);

INSERT INTO Consignor (Customer_ID, Payout_Method, Tax_Form_On_File) VALUES
  (97, 'Store Credit', TRUE),
  (118, 'Direct Deposit', TRUE),
  (142, 'Store Credit', TRUE),
  (166, 'Store Credit', TRUE),
  (172, 'Store Credit', TRUE),
  (195, 'Store Credit', TRUE),
  (208, 'Check', TRUE),
  (226, 'Check', TRUE),
  (240, 'Store Credit', TRUE),
  (247, 'Check', TRUE),
  (255, 'Direct Deposit', TRUE);

INSERT INTO Rental_Customer (Customer_ID, ID_Verified, Deposit_On_File) VALUES
  (44, TRUE, TRUE),
  (58, TRUE, TRUE),
  (63, TRUE, TRUE),
  (72, TRUE, TRUE),
  (79, TRUE, TRUE),
  (85, TRUE, FALSE),
  (160, TRUE, FALSE),
  (188, TRUE, TRUE),
  (204, TRUE, TRUE),
  (219, TRUE, TRUE),
  (231, TRUE, FALSE);

INSERT INTO Consignor_Agreement (Agreement_ID, Agreement_Date, Expiration_Date, Commission_Rate, Consignor_ID) VALUES
  (301, '2026-02-05', '2027-02-05', 0.4, 97),
  (302, '2026-05-10', '2027-05-10', 0.4, 118),
  (303, '2026-05-30', '2027-05-30', 0.35, 142),
  (304, '2026-08-21', '2027-08-21', 0.4, 166),
  (305, '2026-08-29', '2027-08-29', 0.45, 172),
  (306, '2026-02-12', '2027-02-12', 0.4, 195),
  (307, '2026-01-28', '2027-01-28', 0.4, 208),
  (308, '2026-06-15', '2027-06-15', 0.5, 226),
  (309, '2026-06-24', '2027-06-24', 0.5, 240),
  (310, '2026-07-20', '2027-07-20', 0.5, 247),
  (311, '2026-05-11', '2027-05-11', 0.45, 255);

INSERT INTO Intake (Intake_ID, Intake_Date, Intake_Type, Customer_ID, Inspector_ID) VALUES
  (302, '2026-02-11', 'Consignment', 97, 9),
  (388, '2026-04-02', 'Purchase', 72, 9),
  (412, '2026-05-14', 'Consignment', 118, 7),
  (415, '2026-09-01', 'Consignment', 172, 13),
  (418, '2026-02-12', 'Consignment', 195, 7),
  (421, '2026-02-02', 'Consignment', 208, 9),
  (424, '2026-06-19', 'Consignment', 226, 12),
  (427, '2026-06-28', 'Consignment', 240, 9),
  (430, '2026-07-23', 'Consignment', 247, 12),
  (433, '2026-05-14', 'Consignment', 255, 12),
  (455, '2026-06-03', 'Consignment', 142, 7),
  (471, '2026-07-19', 'Donation', 226, 11),
  (480, '2026-09-03', 'Purchase', 85, 13),
  (481, '2026-09-20', 'Purchase', 112, 11),
  (482, '2026-01-11', 'Purchase', 255, 12),
  (483, '2026-09-11', 'Purchase', 85, 12),
  (484, '2026-07-24', 'Purchase', 44, 11),
  (485, '2026-09-20', 'Donation', 166, 11),
  (486, '2026-10-13', 'Donation', 23, 11),
  (487, '2026-04-29', 'Donation', 195, 12);

INSERT INTO Item (Item_ID, Item_Name, Brand, Color, Size, Item_Type, Era, Style) VALUES
  (1001, 'Wrap Dress', 'Laura Ashley', 'Teal', 'S', 'Clothing', '1970s', 'bohemian'),
  (1002, 'Wrap Dress', 'Diane von Furstenberg', 'Teal', 'S', 'Clothing', '1970s', 'bohemian'),
  (1003, 'Floral Maxi Dress', 'Gunne Sax', 'Rust', 'M', 'Clothing', '1970s', 'bohemian'),
  (1004, 'Prairie Dress', 'Laura Ashley', 'Teal', 'L', 'Clothing', '1970s', 'bohemian'),
  (1005, 'Wool Two-Piece Suit', 'Hart Schaffner Marx', 'Charcoal', '40R', 'Clothing', '1960s', 'formal'),
  (1006, 'Prairie Dress', 'Laura Ashley', 'Mustard', 'M', 'Clothing', '1970s', 'bohemian'),
  (1007, 'Wrap Dress', 'Laura Ashley', 'Burgundy', 'L', 'Clothing', '1970s', 'bohemian'),
  (1008, 'Tiered Midi Dress', 'Laura Ashley', 'Burgundy', 'XS', 'Clothing', '1970s', 'bohemian'),
  (1009, 'Wrap Dress', 'Laura Ashley', 'Cream', 'L', 'Clothing', '1970s', 'bohemian'),
  (1010, 'Wrap Dress', 'Gunne Sax', 'Cream', 'L', 'Clothing', '1970s', 'bohemian'),
  (1011, 'Tiered Midi Dress', 'Laura Ashley', 'Cream', 'M', 'Clothing', '1970s', 'bohemian'),
  (1012, 'Wrap Dress', 'Laura Ashley', 'Olive', 'XS', 'Clothing', '1970s', 'bohemian'),
  (1013, 'Tiered Midi Dress', 'Laura Ashley', 'Mustard', 'L', 'Clothing', '1970s', 'bohemian'),
  (1014, 'Three-Piece Suit', 'Botany 500', 'Brown', '40R', 'Clothing', '1960s', 'formal'),
  (1015, 'Herringbone Suit', 'Brooks Brothers', 'Mustard', '38R', 'Clothing', '1960s', 'formal'),
  (1016, 'Herringbone Suit', 'Brooks Brothers', 'Rust', '42L', 'Clothing', '1960s', 'formal'),
  (1017, 'Shawl-Collar Tuxedo', 'Hart Schaffner Marx', 'Olive', '40R', 'Clothing', '1960s', 'formal'),
  (1018, 'Three-Piece Suit', 'Brooks Brothers', 'Ivory', '40R', 'Clothing', '1960s', 'formal'),
  (1019, 'Herringbone Suit', 'Brooks Brothers', 'Cream', '38R', 'Clothing', '1960s', 'formal'),
  (1020, 'Lace Wedding Ensemble', NULL, 'Ivory', 'S', 'Clothing', '1950s', 'formal'),
  (1021, 'Slim Mod Suit', 'Brooks Brothers', 'Ivory', '38R', 'Clothing', '1960s', 'formal'),
  (1022, 'Shawl-Collar Tuxedo', 'Botany 500', 'Olive', '40S', 'Clothing', '1960s', 'formal'),
  (1023, 'Slim Mod Suit', 'Brooks Brothers', 'Teal', '40R', 'Clothing', '1960s', 'formal'),
  (1024, 'Herringbone Suit', 'Botany 500', 'Cream', '42L', 'Clothing', '1960s', 'formal'),
  (1025, 'Herringbone Suit', 'Botany 500', 'Rust', '40S', 'Clothing', '1960s', 'formal'),
  (1026, 'Windbreaker', 'Levi''s', 'Teal', 'S', 'Clothing', '1980s', 'casual'),
  (1027, 'Varsity Jacket', 'Members Only', 'Black', 'S', 'Clothing', '1980s', 'casual'),
  (1028, 'Leather Bomber', 'Wilsons', 'Olive', 'S', 'Clothing', '1980s', 'casual'),
  (1029, 'Leather Bomber', 'Members Only', 'Navy', 'XL', 'Clothing', '1980s', 'casual'),
  (1030, 'Windbreaker', 'Levi''s', 'Black', 'XL', 'Clothing', '1980s', 'casual'),
  (1031, 'Leather Bomber', 'Wilsons', 'Olive', 'L', 'Clothing', '1980s', 'casual'),
  (1032, 'Leather Bomber', 'Levi''s', 'Brown', 'XL', 'Clothing', '1980s', 'casual'),
  (1033, 'Windbreaker', 'Members Only', 'Ivory', 'XS', 'Clothing', '1980s', 'casual'),
  (1034, 'Varsity Jacket', 'Wilsons', 'Brown', 'L', 'Clothing', '1980s', 'casual'),
  (1035, 'Varsity Jacket', 'Members Only', 'Burgundy', 'L', 'Clothing', '1980s', 'casual'),
  (1036, 'Leather Bomber', 'Members Only', 'Rust', 'XS', 'Clothing', '1980s', 'casual'),
  (1037, 'Leather Bomber', 'Wilsons', 'Olive', 'XL', 'Clothing', '1980s', 'casual'),
  (1038, 'Straight-Leg Jeans', 'Guess', 'Teal', 'XS', 'Clothing', '1990s', 'streetwear'),
  (1039, '501 Jeans', 'Levi''s', 'Brown', 'L', 'Clothing', '1990s', 'streetwear'),
  (1040, 'Carpenter Jeans', 'Calvin Klein', 'Teal', 'M', 'Clothing', '1990s', 'streetwear'),
  (1041, 'Straight-Leg Jeans', 'Guess', 'Burgundy', 'M', 'Clothing', '1990s', 'streetwear'),
  (2010, 'Sterling Cuff Bracelet', NULL, 'Rust', NULL, 'Jewelry', '1970s', 'bohemian'),
  (2011, 'Turquoise Squash Blossom Necklace', NULL, 'Turquoise', NULL, 'Jewelry', '1960s', 'formal'),
  (2012, 'Art Deco Paste Brooch', NULL, 'Brown', NULL, 'Jewelry', '1930s', 'formal'),
  (3006, 'Silk Paisley Scarf', NULL, 'Olive', NULL, 'Accessory', '1970s', 'bohemian'),
  (3007, 'Leather Top-Handle Handbag', NULL, 'Brown', NULL, 'Accessory', '1980s', 'work'),
  (3008, 'Wool Fedora', NULL, 'Navy', NULL, 'Accessory', '1950s', 'formal'),
  (3009, 'Beaded Evening Clutch', NULL, 'Brown', NULL, 'Accessory', '1960s', 'formal');

INSERT INTO Consignor_Payout (Payout_ID, Payout_Date, Payout_Amount, Payout_Method, Consignor_ID) VALUES
  (93, '2026-07-22', 72.0, 'Direct Deposit', 118),
  (94, '2026-03-04', 87.75, 'Check', 208),
  (95, '2026-07-28', 36.25, 'Check', 240),
  (96, '2026-07-28', 41.25, 'Direct Deposit', 255),
  (97, '2026-08-03', 34.38, 'Check', 255),
  (98, '2026-09-23', 20.62, 'Check', 226),
  (99, '2026-10-02', 38.5, 'Direct Deposit', 255),
  (100, '2026-10-16', 18.75, 'Direct Deposit', 226),
  (101, '2026-10-18', 24.75, 'Check', 208),
  (102, '2026-10-19', 45.38, 'Check', 255),
  (103, '2026-10-21', 28.75, 'Check', 226),
  (104, '2026-10-27', 26.25, 'Direct Deposit', 240);

INSERT INTO Inventory_Item (Item_ID, Initial_Price, Listed_Price, Status, Intake_ID, Agreement_ID) VALUES
  (1001, 75, 75.0, 'in_stock', 430, 310),
  (1002, 120, 120.0, 'in_stock', 483, NULL),
  (1003, 95, 95, 'in_stock', 388, NULL),
  (1004, 100, 100.0, 'in_stock', 484, NULL),
  (1005, 160, 120, 'sold', 412, 302),
  (1006, 115, 86.25, 'sold', 481, NULL),
  (1007, 100, 75.0, 'sold', 482, NULL),
  (1008, 70, 52.5, 'sold', 427, 309),
  (1009, 75, 56.25, 'sold', 484, NULL),
  (1010, 95, 47.5, 'sold', 487, NULL),
  (1011, 75, 37.5, 'sold', 424, 308),
  (1012, 90, 45.0, 'sold', 487, NULL),
  (1013, 70, 35.0, 'sold', 480, NULL),
  (1014, 175, 175.0, 'in_stock', 424, 308),
  (1015, 175, 175.0, 'in_stock', 486, NULL),
  (1016, 175, 175.0, 'in_stock', 487, NULL),
  (1017, 220, 220.0, 'in_stock', 487, NULL),
  (1018, 165, 123.75, 'in_stock', 486, NULL),
  (1019, 150, 112.5, 'sold', 484, NULL),
  (1020, 420, 420, 'in_stock', 302, 301),
  (1021, 195, 146.25, 'sold', 421, 307),
  (1022, 135, 67.5, 'in_stock', 433, 311),
  (1023, 145, 72.5, 'sold', 485, NULL),
  (1024, 145, 72.5, 'sold', 482, NULL),
  (1025, 145, 72.5, 'sold', 427, 309),
  (1026, 110, 110.0, 'in_stock', 418, 306),
  (1027, 75, 75.0, 'sold', 433, 311),
  (1028, 100, 100.0, 'in_stock', 486, NULL),
  (1029, 130, 130.0, 'in_stock', 481, NULL),
  (1030, 60, 45.0, 'sold', 487, NULL),
  (1031, 110, 82.5, 'sold', 433, 311),
  (1032, 130, 97.5, 'in_stock', 433, 311),
  (1033, 55, 41.25, 'sold', 421, 307),
  (1034, 70, 35.0, 'sold', 487, NULL),
  (1035, 125, 62.5, 'sold', 433, 311),
  (1036, 95, 47.5, 'in_stock', 481, NULL),
  (1037, 115, 57.5, 'sold', 424, 308),
  (1038, 70, 70.0, 'sold', 433, 311),
  (1039, 50, 50.0, 'in_stock', 481, NULL),
  (1040, 70, 52.5, 'sold', 486, NULL),
  (1041, 55, 41.25, 'sold', 424, 308),
  (2010, 95, 95, 'in_stock', 433, 311),
  (2011, 520, 520, 'in_stock', 455, 303),
  (2012, 60, 60, 'in_stock', 427, 309),
  (3006, 35, 35, 'in_stock', 485, NULL),
  (3007, 75, 60, 'in_stock', 471, NULL),
  (3008, 55, 55, 'in_stock', 418, 306),
  (3009, 65, 65, 'in_stock', 480, NULL);

INSERT INTO Clothing (Item_ID, Garment_Type, Fabric) VALUES
  (1001, 'Dress', 'Polyester'),
  (1002, 'Dress', 'Rayon'),
  (1003, 'Dress', 'Cotton'),
  (1004, 'Dress', 'Polyester'),
  (1005, 'Suit', 'Wool'),
  (1006, 'Dress', 'Rayon'),
  (1007, 'Dress', 'Rayon'),
  (1008, 'Dress', 'Polyester'),
  (1009, 'Dress', 'Polyester'),
  (1010, 'Dress', 'Cotton'),
  (1011, 'Dress', 'Cotton'),
  (1012, 'Dress', 'Polyester'),
  (1013, 'Dress', 'Rayon'),
  (1014, 'Suit', 'Sharkskin'),
  (1015, 'Suit', 'Sharkskin'),
  (1016, 'Suit', 'Wool'),
  (1017, 'Suit', 'Sharkskin'),
  (1018, 'Suit', 'Wool'),
  (1019, 'Suit', 'Mohair'),
  (1020, 'Dress', 'Silk'),
  (1021, 'Suit', 'Sharkskin'),
  (1022, 'Suit', 'Wool'),
  (1023, 'Suit', 'Mohair'),
  (1024, 'Suit', 'Sharkskin'),
  (1025, 'Suit', 'Wool'),
  (1026, 'Jacket', 'Leather'),
  (1027, 'Jacket', 'Nylon'),
  (1028, 'Jacket', 'Leather'),
  (1029, 'Jacket', 'Leather'),
  (1030, 'Jacket', 'Denim'),
  (1031, 'Jacket', 'Denim'),
  (1032, 'Jacket', 'Denim'),
  (1033, 'Jacket', 'Nylon'),
  (1034, 'Jacket', 'Leather'),
  (1035, 'Jacket', 'Nylon'),
  (1036, 'Jacket', 'Leather'),
  (1037, 'Jacket', 'Denim'),
  (1038, 'Jeans', 'Denim'),
  (1039, 'Jeans', 'Denim'),
  (1040, 'Jeans', 'Denim'),
  (1041, 'Jeans', 'Denim');

INSERT INTO Tags (Item_ID, Manager_ID, Tag_Color, Discount_Percent) VALUES
  (1005, 2, 'Blue', 25),
  (1006, 5, 'Blue', 25),
  (1007, 1, 'Blue', 25),
  (1008, 1, 'Blue', 25),
  (1009, 1, 'Blue', 25),
  (1010, 2, 'Red', 50),
  (1011, 5, 'Red', 50),
  (1012, 5, 'Red', 50),
  (1013, 2, 'Red', 50),
  (1018, 1, 'Blue', 25),
  (1019, 1, 'Blue', 25),
  (1021, 2, 'Blue', 25),
  (1022, 1, 'Red', 50),
  (1023, 2, 'Red', 50),
  (1024, 5, 'Red', 50),
  (1025, 5, 'Red', 50),
  (1030, 5, 'Blue', 25),
  (1031, 1, 'Blue', 25),
  (1032, 5, 'Blue', 25),
  (1033, 1, 'Blue', 25),
  (1034, 2, 'Red', 50),
  (1035, 1, 'Red', 50),
  (1036, 2, 'Red', 50),
  (1037, 5, 'Red', 50),
  (1040, 2, 'Blue', 25),
  (1041, 2, 'Blue', 25),
  (3007, 5, 'Red', 20);

INSERT INTO Stocks (Store_Number, Item_ID, Date_Stocked) VALUES
  (1, 1005, '2026-05-17'),
  (1, 1020, '2026-02-14'),
  (1, 2011, '2026-06-06'),
  (1, 1001, '2026-07-25'),
  (1, 1002, '2026-09-14'),
  (1, 1004, '2026-07-26'),
  (1, 1006, '2026-09-22'),
  (1, 1011, '2026-06-24'),
  (1, 1012, '2026-04-30'),
  (1, 1013, '2026-09-09'),
  (1, 1017, '2026-04-30'),
  (1, 1022, '2026-05-16'),
  (1, 1023, '2026-09-25'),
  (1, 1026, '2026-02-18'),
  (1, 1027, '2026-05-16'),
  (1, 1028, '2026-10-15'),
  (1, 1030, '2026-05-01'),
  (1, 1031, '2026-05-16'),
  (1, 1032, '2026-05-17'),
  (1, 1034, '2026-05-03'),
  (1, 1035, '2026-05-16'),
  (1, 1037, '2026-06-23'),
  (1, 1038, '2026-05-17'),
  (1, 1039, '2026-09-23'),
  (1, 1040, '2026-10-18'),
  (1, 3008, '2026-02-15'),
  (2, 1003, '2026-04-05'),
  (2, 3007, '2026-07-22'),
  (2, 1007, '2026-01-15'),
  (2, 1008, '2026-06-30'),
  (2, 1009, '2026-07-27'),
  (2, 1010, '2026-05-02'),
  (2, 1014, '2026-06-24'),
  (2, 1015, '2026-10-14'),
  (2, 1016, '2026-05-03'),
  (2, 1018, '2026-10-15'),
  (2, 1019, '2026-07-29'),
  (2, 1021, '2026-02-04'),
  (2, 1024, '2026-01-13'),
  (2, 1025, '2026-07-02'),
  (2, 1029, '2026-09-21'),
  (2, 1033, '2026-02-03'),
  (2, 1036, '2026-09-23'),
  (2, 1041, '2026-06-20'),
  (2, 2010, '2026-05-17'),
  (2, 2012, '2026-07-01'),
  (2, 3006, '2026-09-23'),
  (2, 3009, '2026-09-06');

INSERT INTO Rents (Customer_ID, Item_ID, Rental_Date, Due_Date, Return_Date, Rental_Rate, Deposit_Amount) VALUES
  (58, 1014, '2026-08-14', '2026-08-17', '2026-08-17', 45.0, 90.0),
  (58, 1023, '2026-10-16', '2026-10-19', '2026-10-19', 45.0, 90.0),
  (79, 1009, '2026-08-05', '2026-08-08', '2026-08-08', 30.0, 60.0),
  (85, 1028, '2026-11-01', '2026-11-04', '2026-11-04', 25.0, 50.0),
  (160, 1020, '2026-04-24', '2026-04-27', '2026-04-27', 120.0, 200.0),
  (160, 1036, '2026-11-26', '2026-11-29', '2026-11-29', 25.0, 50.0),
  (188, 1020, '2026-06-12', '2026-06-15', '2026-06-15', 120.0, 200.0),
  (204, 1003, '2026-05-10', '2026-05-13', '2026-05-13', 30.0, 50.0),
  (219, 1020, '2026-09-18', '2026-09-21', '2026-09-21', 120.0, 200.0),
  (219, 1016, '2026-06-03', '2026-06-06', '2026-06-06', 45.0, 90.0),
  (219, 1019, '2026-09-13', '2026-09-16', '2026-09-16', 45.0, 90.0),
  (219, 1024, '2026-01-19', '2026-01-22', '2026-01-22', 45.0, 90.0),
  (219, 1032, '2026-08-06', '2026-08-09', '2026-08-09', 25.0, 50.0),
  (231, 1003, '2026-08-22', '2026-08-25', '2026-08-25', 30.0, 50.0);

INSERT INTO Sale (Sale_ID, Sale_Date, Payment_Method, Total_Amount, Customer_ID, Floor_Staff_ID) VALUES
  (2210, '2026-07-08', 'Card', 120.0, 51, 6),
  (2211, '2026-02-14', 'Card', 72.5, 51, 14),
  (2212, '2026-02-18', 'Card', 146.25, 58, 13),
  (2213, '2026-05-20', 'Mobile Pay', 35.0, 79, 6),
  (2214, '2026-05-21', 'Card', 47.5, 23, 3),
  (2215, '2026-06-11', 'Mobile Pay', 75.0, 112, 14),
  (2216, '2026-06-24', 'Cash', 45.0, 127, 3),
  (2217, '2026-07-14', 'Mobile Pay', 72.5, 44, 10),
  (2218, '2026-07-14', 'Mobile Pay', 75.0, 72, 3),
  (2219, '2026-07-20', 'Cash', 62.5, 79, 12),
  (2220, '2026-09-05', 'Mobile Pay', 56.25, 79, 14),
  (2221, '2026-09-09', 'Card', 41.25, 36, 13),
  (2222, '2026-09-10', 'Card', 45.0, 23, 16),
  (2223, '2026-09-18', 'Card', 70.0, 127, 10),
  (2224, '2026-10-02', 'Cash', 37.5, 204, 8),
  (2225, '2026-10-04', 'Cash', 127.5, 160, 17),
  (2226, '2026-10-05', 'Mobile Pay', 82.5, 160, 3),
  (2227, '2026-10-07', 'Mobile Pay', 57.5, 51, 17),
  (2228, '2026-10-13', 'Mobile Pay', 52.5, 23, 16),
  (2229, '2026-10-28', 'Mobile Pay', 72.5, 36, 3),
  (2230, '2026-11-20', 'Mobile Pay', 165.0, 127, 15),
  (2231, '2026-11-22', 'Card', 35.0, 112, 3);

INSERT INTO Sale_Line_Item (Sale_ID, Line_Number, Item_ID, Sale_Price, Payout_ID) VALUES
  (2210, 1, 1005, 120.0, 93),
  (2211, 1, 1024, 72.5, NULL),
  (2212, 1, 1021, 146.25, 94),
  (2213, 1, 1034, 35.0, NULL),
  (2214, 1, 1010, 47.5, NULL),
  (2215, 1, 1007, 75.0, NULL),
  (2216, 1, 1012, 45.0, NULL),
  (2217, 1, 1025, 72.5, 95),
  (2218, 1, 1027, 75.0, 96),
  (2219, 1, 1035, 62.5, 97),
  (2220, 1, 1009, 56.25, NULL),
  (2221, 1, 1041, 41.25, 98),
  (2222, 1, 1030, 45.0, NULL),
  (2223, 1, 1038, 70.0, 99),
  (2224, 1, 1011, 37.5, 100),
  (2225, 1, 1033, 41.25, 101),
  (2225, 2, 1006, 86.25, NULL),
  (2226, 1, 1031, 82.5, 102),
  (2227, 1, 1037, 57.5, 103),
  (2228, 1, 1008, 52.5, 104),
  (2229, 1, 1023, 72.5, NULL),
  (2230, 1, 1040, 52.5, NULL),
  (2230, 2, 1019, 112.5, NULL),
  (2231, 1, 1013, 35.0, NULL);
