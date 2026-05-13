require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const conversionRoutes = require('./routes/conversionRoutes');

const errorHandler = require('./middleware/errorHandler');

const app = express();



// ==============================
// CONNECT DATABASE
// ==============================
connectDB();



// ==============================
// MIDDLEWARE
// ==============================
app.use(cors());

app.use(express.json());

app.use(express.urlencoded({
  extended: true
}));



// ==============================
// STATIC FILES
// ==============================
app.use(
  '/converted',
  express.static(
    path.join(__dirname, 'converted')
  )
);



// ==============================
// ROUTES
// ==============================
app.use('/api/auth', authRoutes);

app.use('/api/conversions', conversionRoutes);



// ==============================
// HEALTH CHECK
// ==============================
app.get('/api/health', (req, res) => {

  res.status(200).json({
    success: true,
    message: 'Convertify backend running'
  });

});



// ==============================
// ERROR HANDLER
// ==============================
app.use(errorHandler);



// ==============================
// SERVER
// ==============================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {

  console.log(
    `🚀 Server running on port ${PORT}`
  );

});