require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const nodemailer = require('nodemailer');
const WorkTogether = require('./models/WorkTogether');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error(err));

// Nodemailer Transport
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Endpoint
app.post('/api/work-together', async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        if (!name || !email || !subject) {
            return res.status(400).json({ error: 'Name, Email, and Subject are required' });
        }

        // 1. Save to MongoDB
        const newEntry = new WorkTogether({ name, email, subject, message });
        await newEntry.save();

        // 2. Send Email
        const mailText = `
New Work Request Received!

Name: ${name}
Email: ${email}
Subject (What they want): ${subject}

Message:
${message || 'No additional message provided.'}

Time: ${new Date().toLocaleString()}
`;

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: 'mohsenmohammed937@gmail.com', // Send to yourself
            replyTo: email,
            subject: `New Inquiry: ${subject}`,
            text: mailText
        };

        try {
            const info = await transporter.sendMail(mailOptions);
            console.log('Email sent: ' + info.response);
        } catch (emailError) {
            // Keep the saved request and tell the visitor email delivery failed.
            console.error('Error sending email:', emailError);
            return res.status(502).json({
                error: 'Your request was saved, but the notification email could not be sent. Please contact us directly.'
            });
        }

        res.status(201).json({ message: 'Request received successfully!' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/', (req, res) => {
    res.send('Portfolio Backend is running.');
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
