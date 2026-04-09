import os
import json
import sqlite3
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
import lightgbm as lgb
from sklearn.ensemble import IsolationForest
import shap

app = Flask(__name__)
CORS(app)

DB_FILE = 'loan_db.sqlite'

# Mock Models
lgb_model = None
iso_forest = None
explainer = None

def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS loans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            applicant_name TEXT,
            credit_score REAL,
            income REAL,
            loan_amount REAL,
            dti REAL,
            employment_years REAL,
            risk_score REAL,
            fraud_flag BOOLEAN,
            shap_values TEXT,
            status TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

def train_mock_models():
    global lgb_model, iso_forest, explainer
    
    print("Training mock models...")
    # Generate some synthetic data
    np.random.seed(42)
    n_samples = 1000
    
    # Features: Credit Score, Income, Loan Amount, DTI, Employment Years
    X = pd.DataFrame({
        'credit_score': np.random.randint(300, 850, n_samples),
        'income': np.random.randint(30000, 200000, n_samples),
        'loan_amount': np.random.randint(5000, 100000, n_samples),
        'dti': np.random.uniform(0.1, 0.6, n_samples),
        'employment_years': np.random.randint(0, 30, n_samples)
    })
    
    # Target: 1 if default, 0 if good
    # Logic: low credit score + high DTI -> higher risk
    risk_prob = ((850 - X['credit_score']) / 550) * 0.5 + (X['dti'] / 0.6) * 0.5
    y = (risk_prob > np.random.rand(n_samples)).astype(int)
    
    # Train LightGBM model
    lgb_model = lgb.LGBMClassifier(n_estimators=50, random_state=42)
    lgb_model.fit(X, y)
    
    # Train Isolation Forest for Fraud Detection
    iso_forest = IsolationForest(contamination=0.01, random_state=42)
    iso_forest.fit(X)
    
    # Setup SHAP Explainer
    explainer = shap.TreeExplainer(lgb_model)
    print("Models ready.")

@app.before_request
def startup():
    if not hasattr(app, 'setup_done'):
        init_db()
        train_mock_models()
        app.setup_done = True

@app.route('/api/applications', methods=['GET'])
def get_applications():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('SELECT * FROM loans ORDER BY id DESC')
    rows = c.fetchall()
    conn.close()
    
    # Columns map
    cols = ['id', 'applicant_name', 'credit_score', 'income', 'loan_amount', 'dti', 'employment_years', 'risk_score', 'fraud_flag', 'shap_values', 'status', 'timestamp']
    loans = []
    for row in rows:
        loan_dict = dict(zip(cols, row))
        if isinstance(loan_dict['fraud_flag'], bytes):
            loan_dict['fraud_flag'] = loan_dict['fraud_flag'] == b'\x01'
        else:
            loan_dict['fraud_flag'] = bool(loan_dict['fraud_flag'])
        loans.append(loan_dict)
        
    return jsonify(loans)

@app.route('/api/evaluate', methods=['POST'])
def evaluate_loan():
    data = request.json
    
    try:
        # Extract features
        features = ['credit_score', 'income', 'loan_amount', 'dti', 'employment_years']
        X_test = pd.DataFrame([{
            'credit_score': float(data['credit_score']),
            'income': float(data['income']),
            'loan_amount': float(data['loan_amount']),
            'dti': float(data['dti']),
            'employment_years': float(data['employment_years'])
        }])
        
        # 1. Fraud Detection
        # Returns -1 for outliers, 1 for inliers
        is_anomaly = int(iso_forest.predict(X_test)[0] == -1)
        
        # 2. Risk Scoring
        # probability of default (class 1)
        risk_score = float(lgb_model.predict_proba(X_test)[0][1] * 100)
        
        # 3. Explainability (SHAP)
        shap_vals = explainer.shap_values(X_test)
        # Expected value + sum of SHAP values = raw model output (log odds)
        # For simple frontend rendering, we'll just send the relative feature impacts
        # In multi-class/binary, SHAP might return a list of arrays. For LightGBM binary, it's usually one array.
        if isinstance(shap_vals, list):
            sv = shap_vals[1][0] # SHAP for class 1
        else:
            sv = shap_vals[0]
            
        shap_dict = {feat: float(val) for feat, val in zip(features, sv)}
        
        # Decision Logic
        status = 'Approved'
        if is_anomaly:
            status = 'Manual Review (Fraud Flag)'
        elif risk_score > 60:
            status = 'Rejected'
        elif risk_score > 30:
            status = 'Manual Review (High DTI)'
            
        # Store in DB
        conn = sqlite3.connect(DB_FILE)
        c = conn.cursor()
        c.execute('''
            INSERT INTO loans (applicant_name, credit_score, income, loan_amount, dti, employment_years, risk_score, fraud_flag, shap_values, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data.get('applicant_name', 'Unknown'),
            data['credit_score'], data['income'], data['loan_amount'], data['dti'], data['employment_years'],
            risk_score, is_anomaly, json.dumps(shap_dict), status
        ))
        conn.commit()
        loan_id = c.lastrowid
        conn.close()
        
        return jsonify({
            'id': loan_id,
            'risk_score': round(risk_score, 2),
            'fraud_flag': bool(is_anomaly),
            'shap_values': shap_dict,
            'status': status
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)
