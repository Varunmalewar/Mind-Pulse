# 🧠 Project Architecture & System Flow: Student Social Media & Mental Health Impact Predictor

This document provides an exhaustive, end-to-end technical explanation of the **Student Social Media & Mental Health Impact Predictor** project. It covers the machine learning lifecycle, backend REST API architecture, frontend interface design, data flow diagrams, and deployment mechanisms.

---

## 📑 Table of Contents

1. [Project Overview](#1-project-overview)
2. [High-Level Architecture](#2-high-level-architecture)
3. [Machine Learning Pipeline (Notebook & Training)](#3-machine-learning-pipeline-notebook--training)
   - [Dataset Overview & Feature Dictionary](#dataset-overview--feature-dictionary)
   - [Exploratory Data Analysis (EDA) & Insights](#exploratory-data-analysis-eda--insights)
   - [Data Cleaning & Outlier Remediation](#data-cleaning--outlier-remediation)
   - [Feature Engineering & Preprocessing Pipelines](#feature-engineering--preprocessing-pipelines)
   - [Model Selection & Hyperparameter Optimization](#model-selection--hyperparameter-optimization)
   - [Model Serialization](#model-serialization)
4. [Backend Architecture (FastAPI Server)](#4-backend-architecture-fastapi-server)
   - [Pydantic Data Models & Validation](#pydantic-data-models--validation)
   - [API Endpoints](#api-endpoints)
   - [Inference Handling & Pipeline Execution](#inference-handling--pipeline-execution)
   - [Static Asset Mounting & CORS](#static-asset-mounting--cors)
5. [Frontend Architecture (Client-Side Interface)](#5-frontend-architecture-client-side-interface)
   - [UI Components & Design System](#ui-components--design-system)
   - [JavaScript Flow & API Communication](#javascript-flow--api-communication)
   - [Score Visualization & Dynamic Feedback](#score-visualization--dynamic-feedback)
6. [End-to-End System Flow (Sequence Diagram)](#6-end-to-end-system-flow-sequence-diagram)
7. [Repository File Structure](#7-repository-file-structure)
8. [Setup, Execution & Deployment Guide](#8-setup-execution--deployment-guide)

---

## 1. Project Overview

The **Student Social Media & Mental Health Impact Predictor** is a production-ready Machine Learning web application designed to assess how digital habits (social media platform choice, screen time, screen unlocks, sleep patterns, physical activity, and study habits) correlate with and predict a student's mental health score.

### Key Objectives:
- **Analyze behavioral indicators**: Identify patterns between digital consumption, physical lifestyle, academic pressures, and mental well-being.
- **Automate End-to-End Preprocessing**: Package transformation logic (log scaling, one-hot encoding, ordinal mapping, and standard scaling) within an immutable Scikit-Learn `Pipeline`.
- **Provide Real-Time Predictions**: Expose a high-performance REST API using FastAPI.
- **Interactive User Interface**: Deliver a modern, accessible web interface with responsive animations and visual analytics.

---

## 2. High-Level Architecture

The system operates across three interconnected tiers:

```mermaid
graph TD
    subgraph Client ["Client Layer (Browser)"]
        UI["Modern UI (HTML5 / CSS3 / JS)"]
        Form["Interactive Assessment Form"]
        Viz["Dynamic Score Gauge & Insights"]
    end

    subgraph Backend ["Server Layer (FastAPI)"]
        API["FastAPI Application (main.py)"]
        Validator["Pydantic Data Validator (StudentData)"]
        Transform["Country Grouping & Payload Structuring"]
        Static["StaticFiles Mount (Frontend Delivery)"]
    end

    subgraph ML ["Machine Learning Layer"]
        ModelPickle["Mental_health_model.pkl"]
        SklearnPipe["Scikit-Learn Pipeline"]
        ColTrans["ColumnTransformer (Encoders + Scalers)"]
        Estimator["Tuned Random Forest Regressor"]
    end

    Form -->|1. Submit JSON Payload| API
    API -->|2. Validate Schema| Validator
    Validator -->|3. Cleaned Data| Transform
    Transform -->|4. Input DataFrame| ModelPickle
    ModelPickle --> SklearnPipe
    SklearnPipe --> ColTrans
    ColTrans --> Estimator
    Estimator -->|5. Raw Score| API
    API -->|6. JSON Response (PredictionResponse)| Viz
    Static -.->|Serves Static Files| UI
```

---

## 3. Machine Learning Pipeline (Notebook & Training)

The model training and data exploration workflow is encapsulated in `Mental_Health.ipynb`.

### Dataset Overview & Feature Dictionary

The dataset `Student Social Media And Mental Health Impact.csv` contains 5,000 student records with 13 features:

| Feature Name | Data Type | Description / Range | Processing Category |
| :--- | :--- | :--- | :--- |
| **`Age`** | Numeric | Age in years (18 – 24) | Standard Numeric |
| **`Gender`** | Categorical | `Male`, `Female` | Nominal Categorical |
| **`Country`** | Categorical | 111 distinct countries | High Cardinality Nominal |
| **`Academic_Level`** | Categorical | `High School`, `Undergraduate`, `Graduate` | Nominal Categorical |
| **`Most_Used_Platform`**| Categorical | `Instagram`, `YouTube`, `TikTok`, `WhatsApp`, etc. | Nominal Categorical |
| **`Purpose_Of_Use`** | Categorical | `Entertainment`, `Education`, `Networking`, `News` | Nominal Categorical |
| **`Avg_Daily_Usage_Hours`**| Numeric | Screen time on social media (1.0 – 8.8 hrs) | Standard Numeric |
| **`Daily_Unlocks`** | Numeric | Frequency of device unlocks per day (62 – 273) | Standard Numeric |
| **`Study_Hours`** | Numeric | Hours spent studying per day (0.3 – 8.3 hrs) | Skewed Numeric |
| **`Physical_Activity_Hours`**| Numeric | Physical exercise per day (0.0 – 4.1 hrs) | Standard Numeric |
| **`Sleep_Hours_Per_Night`** | Numeric | Sleep duration (3.6 – 9.9 hrs) | Standard Numeric |
| **`Stress_Level`** | Categorical | `Low`, `Medium`, `High`, `Very High` | Ordinal Categorical |
| **`Mental_Health_Score`** | Numeric (Target) | Continuous mental health rating (3.6 – 9.4) | Target ($y$) |

---

### Exploratory Data Analysis (EDA) & Insights

During EDA, key relationships were observed:
1. **Screen Time vs. Mental Health**: Strong negative correlation between high `Avg_Daily_Usage_Hours` and `Mental_Health_Score`.
2. **Sleep & Exercise as Buffers**: Higher `Sleep_Hours_Per_Night` and `Physical_Activity_Hours` exhibit strong positive correlations with mental health resilience.
3. **Stress Levels**: A direct ordinal decline in mental health score was observed moving from `Low` $\rightarrow$ `Medium` $\rightarrow$ `High` $\rightarrow$ `Very High` stress.
4. **Country Cardinality**: Out of 111 countries, a small set represents the bulk of the observations. Countries outside the top 10 are grouped into `'Other'` to prevent overfitting and high dimensionality.

---

### Data Cleaning & Outlier Remediation

- **Duplicate Elimination**: Duplicate records were identified and dropped.
- **Negative Value Correction**: Physical activity hours with recording anomalies ($< 0$) were corrected/clipped.
- **Country Grouping**: The top 10 most frequent countries were retained:
  ```python
  top_countries = ['Other', 'India', 'USA', 'Canada', 'Australia', 'UK', 'Germany', 'Mexico', 'Turkey', 'France']
  df['Grouped_Country'] = df['Country'].apply(lambda x: x if x in top_countries else 'Other')
  ```

---

### Feature Engineering & Preprocessing Pipelines

To eliminate data leakage and streamline production inference, all transformations are packaged inside a Scikit-Learn `ColumnTransformer`:

```mermaid
graph LR
    Input["Input DataFrame"] --> CT["ColumnTransformer"]

    subgraph Skewed ["Skewed Numeric Pipeline"]
        CT -->|Study_Hours| Log["FunctionTransformer(np.log1p)"]
        Log --> Scale1["StandardScaler()"]
    end

    subgraph StandardNum ["Numeric Pipeline"]
        CT -->|Age, Usage, Sleep, Activity, Unlocks| Scale2["StandardScaler()"]
    end

    subgraph Ordinal ["Ordinal Pipeline"]
        CT -->|Stress_Level| OrdEnc["OrdinalEncoder(['Low', 'Medium', 'High', 'Very High'])"]
    end

    subgraph Nominal ["Nominal Pipeline"]
        CT -->|Gender, Academic_Level, Platform, Purpose, Grouped_Country| OneHot["OneHotEncoder(handle_unknown='ignore')"]
    end

    Scale1 --> Out["Combined Feature Vector"]
    Scale2 --> Out
    OrdEnc --> Out
    OneHot --> Out
    Out --> Regressor["Random Forest Regressor"]
```

```python
# 1. Skewed pipeline (log transform + standard scale)
skew_pipeline = Pipeline(steps=[
    ('log_transform', FunctionTransformer(np.log1p)),
    ('scaler', StandardScaler())
])

# 2. Plain numeric pipeline
plain_numeric_pipeline = Pipeline(steps=[
    ('scale', StandardScaler())
])

# 3. Ordinal pipeline
ordinal_pipeline = Pipeline(steps=[
    ('ordinal', OrdinalEncoder(categories=[['Low', 'Medium', 'High', 'Very High']]))
])

# 4. Nominal pipeline (One-Hot Encoding)
nominal_pipeline = Pipeline(steps=[
    ('one_hot', OneHotEncoder(handle_unknown='ignore'))
])

# Master Preprocessor
preprocessor = ColumnTransformer(transformers=[
    ('skew_pipeline', skew_pipeline, ['Study_Hours']),
    ('plain_numeric', plain_numeric_pipeline, ['Age', 'Avg_Daily_Usage_Hours', 'Sleep_Hours_Per_Night', 'Physical_Activity_Hours', 'Daily_Unlocks']),
    ('ordinal', ordinal_pipeline, ['Stress_Level']),
    ('normal', nominal_pipeline, ['Gender', 'Academic_Level', 'Most_Used_Platform', 'Purpose_Of_Use', 'Grouped_Country'])
])
```

---

### Model Selection & Hyperparameter Optimization

Two model families were evaluated:
1. **Linear Regression Baseline**: Fast baseline, but limited in capturing non-linear interactions between digital habits and sleep deprivation.
2. **Random Forest Regressor**: Selected for superior handling of non-linear relationships, robustness to multi-collinearity, and high $R^2$ performance.

Hyperparameter tuning was conducted using `RandomizedSearchCV`:
- Evaluated parameters: `n_estimators`, `max_depth`, `min_samples_split`, `min_samples_leaf`, and `max_features`.
- Metric evaluated: $R^2$ score and Root Mean Squared Error (RMSE).

---

### Model Serialization

The complete composite pipeline (preprocessor + tuned Random Forest regressor) is serialized to disk:
```python
joblib.dump(rf_pipeline, "Mental_health_model.pkl")
```
> **Benefit in Production**: The backend does not need manual scaling code or one-hot matrices. Passing a single Pandas DataFrame with raw feature names directly into `model.predict(df)` performs the exact end-to-end transformation chain.

---

## 4. Backend Architecture (FastAPI Server)

The backend (`main.py`) is built with **FastAPI** for asynchronous throughput, type safety, and automatic OpenAPI schema generation.

```mermaid
graph TD
    Req["Incoming POST /predict"] --> Cors["CORSMiddleware"]
    Cors --> Pydantic["Pydantic Validation (StudentData)"]
    Pydantic -->|Valid| Preprocess["Country Grouping Logic"]
    Pydantic -->|Invalid (422)| Err["HTTP 422 Unprocessable Entity"]
    Preprocess --> DF["Build 1-Row pandas.DataFrame"]
    DF --> Inf["Mental_health_model.pkl (.predict)"]
    Inf --> Resp["PredictionResponse(predicted_mental_health_score)"]
```

### Pydantic Data Models & Validation

Strict validation ensures values stay within realistic physiological and survey boundaries:

```python
class StudentData(BaseModel):
    Age: int = Field(..., ge=13, le=100)
    Gender: Literal['Male', 'Female']
    Country: str
    Academic_Level: Literal['Undergraduate', 'Graduate', 'High School']
    Most_Used_Platform: Literal['Facebook', 'LinkedIn', 'Instagram', 'Snapchat', 'Twitter', 'YouTube', 'TikTok', 'LINE', 'KakaoTalk', 'VKontakte', 'WhatsApp', 'WeChat']
    Purpose_Of_Use: Literal['Networking', 'Education', 'Entertainment', 'News']
    Avg_Daily_Usage_Hours: float = Field(..., ge=0, le=24)
    Daily_Unlocks: int = Field(..., ge=0)
    Study_Hours: float = Field(..., ge=0, le=24)
    Physical_Activity_Hours: float = Field(..., ge=0, le=24)
    Sleep_Hours_Per_Night: float = Field(..., ge=0, le=24)
    Stress_Level: Literal['Medium', 'Low', 'Very High', 'High']

class PredictionResponse(BaseModel):
    predicted_mental_health_score: float
```

### API Endpoints

1. **`GET /api`**: Health check and greeting endpoint.
   - Response: `{"message": "Hello from the Mental Health Model API"}`
2. **`POST /predict`**: Model inference endpoint.
   - Accepts: `StudentData` JSON body.
   - Returns: `PredictionResponse` JSON object with the rounded score.
3. **`GET /docs`**: Interactive Swagger UI documentation automatically generated by FastAPI.

### Static Asset Mounting & CORS

- **CORS Middleware**: Configured to accept cross-origin requests from frontend clients.
- **Static Mounting**: Serves the frontend web app directly from the root path:
  ```python
  app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")
  ```

---

## 5. Frontend Architecture (Client-Side Interface)

The frontend resides in the `frontend/` directory and is built using vanilla HTML5, CSS3, and modern ES6+ JavaScript.

```
frontend/
├── index.html   # Semantic layout, hero section, statistics, form inputs, score modal
├── style.css    # Responsive theme, glassmorphic cards, gradients, animations
└── script.js    # Form state management, AJAX fetch calls, score animation & tips logic
```

### Key UI/UX Capabilities:
1. **Dynamic Background & Visual Effects**: Floating particle animation canvas and glassmorphic card styles.
2. **Accessible Input Forms**: Organized into logical categories (Demographics, Screen Time & Social Media Habits, Academic & Physical Well-being).
3. **Animated Counters & Smooth Scroll**: Interactive metrics and dynamic section highlighting on scroll.
4. **SVG Circular Progress Gauge**: Displays the predicted mental health score with smooth cubic-bezier easing.
5. **Contextual Actionable Tips**: Dynamically renders personalized recommendations based on the predicted score range:
   - **Thriving / High Well-being ($> 7.5$)**: Positive reinforcement, maintaining healthy sleep and exercise routines.
   - **Moderate / At-Risk ($5.0 - 7.5$)**: Screen-time reduction tips, notification management, physical activity reminders.
   - **Critical / High Distress ($< 5.0$)**: Immediate stress management guidance, sleep hygiene protocols, and academic balance support.

---

## 6. End-to-End System Flow (Sequence Diagram)

Below is the complete sequence of events from when a user interacts with the interface to when predictions are visualized:

```mermaid
sequenceDiagram
    autonumber
    actor Student as User / Student
    participant Browser as Web Browser (Frontend)
    participant Server as FastAPI Server (Backend)
    participant Pipeline as Scikit-Learn Pipeline (.pkl)

    Student->>Browser: Opens Web Application (http://localhost:8000)
    Browser->>Server: GET /
    Server-->>Browser: Serves index.html, style.css, script.js

    Student->>Browser: Fills Assessment Form & Clicks "Predict Score"
    Browser->>Browser: Client-side validation & loading state activation
    Browser->>Server: POST /predict (JSON Payload)
    
    Server->>Server: Validate payload with Pydantic (StudentData)
    alt Validation Failure
        Server-->>Browser: 422 Unprocessable Entity
        Browser-->>Student: Display Error Notification
    else Validation Success
        Server->>Server: Map Country to Grouped_Country ('Top 10' or 'Other')
        Server->>Server: Construct single-row Pandas DataFrame
        Server->>Pipeline: pipeline.predict(df)
        Pipeline->>Pipeline: Apply ColumnTransformer (Scaling, Log, OneHot, Ordinal)
        Pipeline->>Pipeline: Random Forest regression inference
        Pipeline-->>Server: Raw prediction value (float)
        Server->>Server: Round score to 2 decimal places
        Server-->>Browser: 200 OK {"predicted_mental_health_score": 6.84}
    end

    Browser->>Browser: Animate SVG gauge to 6.84 / 10
    Browser->>Browser: Calculate tailored recommendations
    Browser-->>Student: Smooth scroll to results & display visual feedback
```

---

## 7. Repository File Structure

```text
Yt-ML/
│
├── Mental_Health.ipynb                             # Jupyter Notebook: Data exploration, cleaning, pipeline building, tuning
├── Mental_health_model.pkl                         # Trained & serialized Scikit-Learn Pipeline
├── Student Social Media And Mental Health Impact.csv # Raw dataset (5,000 records)
├── main.py                                         # FastAPI application server & REST endpoints
├── requirements.txt                                 # Python dependencies (FastAPI, Uvicorn, Scikit-Learn, etc.)
├── README.md                                       # High-level project summary
├── explain.md                                      # Comprehensive architecture & flow documentation (this file)
│
└── frontend/                                       # Web Application Client
    ├── index.html                                  # Semantic HTML5 UI layout
    ├── style.css                                   # Styling, glassmorphism, responsive grid, animations
    └── script.js                                   # DOM manipulation, REST API communication, result rendering
```

---

## 8. Setup, Execution & Deployment Guide

### Step 1: Environment Setup
```bash
# Clone the repository
git clone <repo-url>
cd Yt-ML

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate
```

### Step 2: Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 3: Run the FastAPI Server
```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### Step 4: Access the Application (Local)
- **Web App**: Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in any modern browser.
- **Interactive API Docs (Swagger)**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Alternative API Docs (ReDoc)**: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

### Step 5: Production Deployment on Render.com
1. Create a new **Web Service** on [Render](https://render.com).
2. Connect your Git repository.
3. Configure the service settings:
   - **Environment / Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Deploy! Your app and REST API will be live at `https://your-service-name.onrender.com`.

---

## 💡 Summary of Key Architectural Strengths

1. **Zero Training-Serving Skew**: By bundling preprocessing inside Scikit-Learn's `ColumnTransformer` within `Mental_health_model.pkl`, the production API runs identical transformations without manual duplication in Python code.
2. **Resilient Validation**: Pydantic models prevent invalid data formats and values from reaching the model.
3. **Unified Single-Port Delivery**: FastAPI serves both API routes and static frontend assets simultaneously, simplifying hosting and eliminating CORS issues in standalone deployments.
