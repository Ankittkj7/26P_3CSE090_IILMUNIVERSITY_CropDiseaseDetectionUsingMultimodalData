\# 🌱 AgroFusionAI



\### Crop Disease Prediction Using Multimodal Data



\*\*An AI-powered crop disease intelligence platform that combines leaf image analysis with environmental data to support smarter crop health monitoring.\*\*



\\<p align="center">

\&#x20; \\<strong>🌿 Detect • Analyze • Understand • Protect\\</strong>

\\</p>



\---



\## 📌 About the Project



\*\*AgroFusionAI\*\* is a multimodal AI-based crop disease prediction system designed to help identify crop diseases through a combination of visual leaf analysis and environmental information.



Unlike systems that rely only on leaf images, AgroFusionAI brings together image-based deep learning and environmental parameters to provide a more comprehensive crop health assessment.



The platform is developed as an integrated web application with a React frontend and a FastAPI backend.



\## ✨ Key Features



\- \*\*AI-Based Disease Prediction\*\* – Analyze uploaded crop leaf images using a deep learning model.

\- \*\*Multimodal Intelligence\*\* – Combine image information with environmental parameters.

\- \*\*Environmental Analysis\*\* – Consider temperature, humidity, rainfall, wind speed, soil pH, soil moisture and nitrogen.

\- \*\*Prediction Results\*\* – View predicted disease, confidence score, severity and recommendations.

\- \*\*Grad-CAM Visualization\*\* – Visual explanation of important image regions used by the model.

\- \*\*3D Leaf Visualization\*\* – Reconstruct and visualize analyzed leaves.

\- \*\*Prediction History\*\* – Access previously generated prediction records.

\- \*\*Analytics Dashboard\*\* – Explore prediction insights and disease statistics.

\- \*\*Admin Dashboard\*\* – Administrative access and platform monitoring.

\- \*\*AI-Assisted Experience\*\* – Designed to make crop disease information easier to understand.



\## 🧠 AI Model Architecture



AgroFusionAI uses a \*\*Hybrid CNN-Transformer architecture with late fusion\*\*.



The system is designed to combine two information streams:



1\. \*\*Image Modality:\*\* Extracts visual features from crop leaf images.

2\. \*\*Environmental Modality:\*\* Processes environmental and soil-related parameters.



The extracted information is combined through a late-fusion approach to generate a multimodal prediction.



\### Model Performance



| Metric         | Reported Result |

| -------------- | --------------: |

| Test Accuracy  |        99.3248% |

| Macro F1-Score |        98.9173% |



\*These are the reported evaluation results of the trained model. Performance may vary with dataset composition and evaluation conditions.\*



\## 🛠️ Technology Stack



| Component            | Technologies                |

| -------------------- | --------------------------- |

| Frontend             | React, TypeScript, Vite     |

| Styling              | Tailwind CSS                |

| Backend              | Python, FastAPI             |

| Deep Learning        | PyTorch                     |

| Computer Vision      | OpenCV                      |

| 3D Visualization     | Three.js, React Three Fiber |

| Data Visualization   | Recharts                    |

| Database             | SQLAlchemy                  |

| Model Explainability | Grad-CAM                    |

| Leaf Reconstruction  | Trimesh, rembg              |



\## 🏗️ Project Architecture



```text

AgroFusionAI/

│

├── backend/

│   ├── app/

│   │   ├── api/             # API endpoints

│   │   ├── core/            # Core security

│   │   ├── db/              # Database models and setup

│   │   ├── ml/              # AI/ML models and prediction logic

│   │   └── schemas/         # Data schemas

│   │

│   ├── train/               # Model training and evaluation

│   └── create\_admin.py

│

├── frontend/

│   ├── public/              # Images and visual assets

│   └── src/

│       ├── components/      # Reusable UI components

│       ├── hooks/           # React hooks

│       ├── layouts/         # Application layouts

│       ├── pages/           # Application pages

│       ├── services/        # API services

│       └── App.tsx

│

├── requirements.txt

├── package.json

└── README.md

```



\## 🚀 Getting Started



\### 1. Clone the Repository



```bash

git clone https://github.com/Ankittkj7/26P\_3CSE090\_IILMUNIVERSITY\_CropDiseaseDetectionUsingMultimodalData.git



cd 26P\_3CSE090\_IILMUNIVERSITY\_CropDiseaseDetectionUsingMultimodalData

```



\### 2. Backend Setup



Create and activate a virtual environment:



```bash

python -m venv .venv

```



Windows PowerShell:



```powershell

.\\.venv\\Scripts\\Activate.ps1

```



Install backend dependencies:



```bash

pip install -r requirements.txt

```



Start the FastAPI server:



```bash

uvicorn backend.app.main:app --reload

```



Backend API:



```text

http://127.0.0.1:8000

```



Interactive API documentation:



```text

http://127.0.0.1:8000/docs

```



\### 3. Frontend Setup



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



Open the local URL displayed by Vite in your browser.



\## 📊 Application Modules



| Module          | Description                                              |

| --------------- | -------------------------------------------------------- |

| Dashboard       | Overview of the crop disease intelligence platform       |

| Prediction      | Upload leaf images and provide environmental information |

| History         | Review previous predictions                              |

| Analytics       | Visualize disease and prediction insights                |

| About           | Learn about the project                                  |

| Admin Dashboard | Administrative monitoring and management                 |



\## 🔬 Dataset \& Model Development



The project uses the PlantVillage dataset for leaf disease image classification and model development.



The model development workflow includes:



\- Dataset preparation and metadata generation

\- Training and validation split creation

\- Image preprocessing

\- Multimodal feature integration

\- Model training and evaluation

\- Confusion matrix and classification metrics



\## 🎯 Project Objectives



\- Make AI-assisted crop disease identification more accessible.

\- Combine visual and environmental information for multimodal analysis.

\- Provide understandable prediction results and visual explanations.

\- Support informed crop health monitoring.

\- Explore the practical application of AI and deep learning in agriculture.



\## 🔮 Future Scope



\- Expand support for more crops and disease categories.

\- Integrate real-time weather and soil data sources.

\- Improve model generalization using diverse field images.

\- Enhance disease severity estimation.

\- Explore mobile-friendly deployment.

\- Add multilingual assistance for farmers.



\## 👨‍💻 Development



\*\*Project Name:\*\* AgroFusionAI

\*\*Official Project Title:\*\* Crop Disease Prediction Using Multimodal Data

\*\*Project Repository:\*\* \[GitHub Repository](https://github.com/Ankittkj7/26P\_3CSE090\_IILMUNIVERSITY\_CropDiseaseDetectionUsingMultimodalData)



\## ⚠️ Disclaimer



AgroFusionAI is an academic AI/ML project developed for crop disease prediction research and demonstration. Its predictions are intended as decision-support information and should not replace professional agricultural diagnosis or expert advice.



\## 📜 License



A license has not yet been specified for this repository. All rights and usage permissions should be confirmed by the project owners before redistribution.



\---



\\<p align="center">   🌱 \\<strong>AgroFusionAI\\</strong>\\<br/>   \\<em>Bringing Artificial Intelligence Closer to Agriculture.\\</em> \\</p>



