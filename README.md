# 🏙️ SmartCivic

**SmartCivic** is an intelligent, AI-powered civic complaint management platform designed to bridge the gap between citizens and government departments. It enables citizens to seamlessly report infrastructural issues (potholes, water leaks, streetlights, etc.), while providing municipal authorities with a powerful dashboard for tracking, resolving, and analyzing these complaints.

---

## ✨ Key Features

- **🤖 AI Auto-Classification & Routing:** Powered by Google Gemini and LangChain, SmartCivic automatically categorizes citizen complaints and routes them to the correct department (e.g., PWD, Jal Board, DISCOM) based on the description and images.
- **🗺️ GIS Live Map:** An interactive, map-based interface using Leaflet.js that displays real-time complaints in the city, filterable by department, priority, and status.
- **⏳ Auto-Escalation & SLA Tracking:** Enforces Service Level Agreements (SLAs). If an issue is not resolved within the stipulated timeframe, it is automatically escalated to higher authorities (Supervisor -> Municipal Commissioner).
- **💬 AI Civic Assistant (RAG Chatbot):** A built-in intelligent chatbot that answers citizen queries regarding department jurisdictions, SLA timelines, and complaint tracking, utilizing FAISS vector store and HuggingFace embeddings.
- **🔔 Real-time Notifications:** Instant updates via Socket.IO whenever a complaint status changes, an officer is assigned, or an issue is resolved.
- **👍 Duplicate Detection & Crowdsourcing:** Prevents duplicate complaints by showing similar issues nearby. Citizens can "upvote" or "support" existing complaints to increase their priority.
- **📊 Analytics Dashboard:** Comprehensive charts and analytics for admins to track departmental performance and resolution times.

---

## 🛠️ Tech Stack

### Frontend (Client)
- **Framework:** React 19 + Vite
- **Styling:** Tailwind CSS, Framer Motion
- **State Management:** Redux Toolkit
- **Maps:** Leaflet, React-Leaflet
- **Charts:** Chart.js, React-Chartjs-2
- **Networking:** Axios, Socket.IO Client

### Backend (Server)
- **Framework:** Node.js, Express.js
- **Database:** MongoDB (Mongoose)
<<<<<<< HEAD
- **AI & NLP:** Google Generative AI (Gemini), LangChain, FAISS, HuggingFace Transformers
=======
- **AI:** Google Generative AI (Gemini), LangChain, FAISS, HuggingFace
>>>>>>> 997f60706c74a13ae90448275f0c291400ac33de
- **Real-time:** Socket.IO
- **File Uploads:** Multer, Cloudinary
- **Authentication:** JWT (JSON Web Tokens), bcryptjs

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (Local or Atlas)
<<<<<<< HEAD
- Hugging Face Access Token (Free at huggingface.co/settings/tokens) or Google Gemini API Key
=======
- Google Gemini API Key
>>>>>>> 997f60706c74a13ae90448275f0c291400ac33de
- Cloudinary Account (for image uploads)

### 1. Clone the Repository
```bash
git clone https://github.com/MuditGarg1/Smart-Civic.git
cd SmartCivic
```

### 2. Backend Setup
```bash
cd server
npm install
```
Create a `.env` file in the `server` directory with the following variables:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
<<<<<<< HEAD
HF_TOKEN=your_free_huggingface_token
HF_MODEL=Qwen/Qwen2.5-72B-Instruct
# Optional backup:
=======
>>>>>>> 997f60706c74a13ae90448275f0c291400ac33de
GEMINI_API_KEY=your_gemini_api_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```
Run the backend server:
```bash
npm run dev
```
*(Optional)* You can seed the database with initial demo data:
```bash
npm run seed
```

### 3. Frontend Setup
```bash
cd ../client
npm install
```
Create a `.env` file in the `client` directory:
```env
VITE_API_URL=http://localhost:5000
```
Run the frontend application:
```bash
npm run dev
```

---

## 👥 User Roles

SmartCivic supports multiple user roles for a complete ecosystem:
1. **Citizen:** Can report issues, track status, chat with the AI assistant, and verify resolutions.
2. **Officer:** Field workers who receive assigned complaints, update statuses, and upload proof of resolution.
3. **Department Admin:** Manages officers and monitors department-wide SLAs.
4. **Super Admin:** Has a holistic view of the entire city's operations and analytics.

*Demo accounts are available on the login page for testing all roles.*

---

## 📂 Project Structure

```
SmartCivic/
├── client/                # React Frontend
│   ├── public/            # Static assets
│   ├── src/               # React components, pages, redux slices
│   └── package.json
├── server/                # Express Backend
│   ├── config/            # Database configurations
│   ├── controllers/       # Route logic
│   ├── models/            # Mongoose schemas
│   ├── routes/            # API endpoints
│   ├── services/          # Business logic (AI RAG, Escalation cron jobs)
│   ├── vectorstore/       # FAISS embeddings storage
│   └── server.js          # Entry point
└── README.md
```

---


