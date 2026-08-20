# 🚀 XAMPP SETUP INSTRUCTIONS FOR I-TECKNOLOGI PROJECT MANAGEMENT SYSTEM

## ⚠️ **IMPORTANT: DATABASE COMPATIBILITY**

The original project was designed for **PostgreSQL**, but you're using **XAMPP with MySQL/MariaDB**. I have converted everything to work with MySQL.

## 📋 **STEP-BY-STEP SETUP FOR XAMPP**

### **Step 1: Start XAMPP Services**
1. Open XAMPP Control Panel
2. Start **Apache** (web server)
3. Start **MySQL** (database)

### **Step 2: Create Database via phpMyAdmin**
1. Open browser: **`http://localhost/phpmyadmin`** (or `http://localhost:8080/phpmyadmin`)
2. Click **"New"** in left sidebar
3. Database name: **`iteck`**
4. Click **"Create"**

### **Step 3: Run Schema (MySQL Version)**
1. Click on the **`iteck`** database
2. Click **"SQL"** tab
3. Copy contents of: **`C:\Users\HP\Downloads\task_workspace\task_no_2_fixed\schema_MYSQL.sql`**
4. Paste and click **"Go"**

### **Step 4: Run Migration (MySQL Version)**
1. Stay on **`iteck`** database
2. Click **"SQL"** tab
3. Copy contents of: **`C:\Users\HP\Downloads\task_workspace\task_no_2_fixed\COMPLETE_DATABASE_MIGRATION_MYSQL.sql`**
4. Paste and click **"Go"**

### **Step 5: Run Sample Data (MySQL Version)**
1. Stay on **`iteck`** database
2. Click **"SQL"** tab
3. Copy contents of: **`C:\Users\HP\Downloads\task_workspace\task_no_2_fixed\sample_data_seed_MYSQL.sql`**
4. Paste and click **"Go"**

### **Step 6: Deploy the Files**
1. Copy the entire **`task_no_2_fixed`** folder to your XAMPP htdocs:
   - Copy to: **`C:\xampp\htdocs\itecknologi\`** (create this folder)
   - Or directly to: **`C:\xampp\htdocs\`** (root)

### **Step 7: Access the Application**
1. Open browser: **`http://localhost/itecknologi/`** (if in subfolder)
2. Or: **`http://localhost/`** (if in root)

### **Step 8: Login**
- **Username:** `admin`
- **Password:** `password123`

## 🔧 **FILES MODIFIED FOR MYSQL COMPATIBILITY**

I created these MySQL-specific files:
- `schema_MYSQL.sql` - MySQL version of the database schema
- `COMPLETE_DATABASE_MIGRATION_MYSQL.sql` - MySQL migration
- `sample_data_seed_MYSQL.sql` - MySQL sample data
- `api/config.php` - Updated to use MySQL connection

## 🧪 **TESTING**

After setup, you should see:
- ✅ Dashboard with real data (3 projects, 9 tasks, 4 users)
- ✅ All new features working (calendar, gantt, workload, etc.)
- ✅ Sample users: admin, john, sarah, mike (all password: `password123`)

## ⚠️ **KNOWN LIMITATIONS**

1. **UUID Generation:** Using PHP function instead of PostgreSQL's native UUID
2. **JSON Data Types:** Using TEXT instead of JSON columns
3. **Date Functions:** Some PostgreSQL-specific functions replaced with MySQL equivalents

## 🆘 **IF YOU WANT TO USE POSTGRADLAM WITH XAMPP**

1. Install PostgreSQL separately on your system
2. Update `api/config.php` back to PostgreSQL settings:
   ```php
   $DB_HOST = '127.0.0.1';
   $DB_PORT = '5432';
   $DB_NAME = 'iteck';
   $DB_USER = 'iteck_app';
   $DB_PASS = '12345678';
   ```
3. Use the original PostgreSQL files instead of MySQL versions

## 📞 **TROUBLESHOOTING**

**If you see "Database connection failed":**
- Make sure MySQL is running in XAMPP Control Panel
- Check database credentials in `api/config.php`
- Verify the database `iteck` exists in phpMyAdmin

**If you see empty dashboard:**
- Make sure you ran all 3 SQL files (schema, migration, sample data)
- Refresh the page after login
- Check browser console for errors (F12)

**If pages don't load:**
- Make sure Apache is running in XAMPP Control Panel
- Check that files are in the correct htdocs folder
- Verify the URL is correct

## 🎯 **NEXT STEPS**

Once everything is working:
1. Test all new features (calendar, gantt, workload, etc.)
2. Add your own users and projects
3. Customize the system for your needs
4. Report any issues for fixes