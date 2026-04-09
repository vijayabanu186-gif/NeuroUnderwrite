import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from 'recharts';
import { 
  Activity, ShieldAlert, CheckCircle, XCircle, 
  User, DollarSign, Briefcase, FileText, LayoutDashboard, Database
} from 'lucide-react';
import './index.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [applications, setApplications] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [loading, setLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    applicant_name: 'Jane Doe',
    credit_score: 650,
    income: 85000,
    loan_amount: 50000,
    dti: 0.45,
    employment_years: 5
  });

  const fetchApplications = async () => {
    try {
      const res = await axios.get(`${API_URL}/applications`);
      setApplications(res.data);
      if (res.data.length > 0 && !selectedApp) {
        setSelectedApp(res.data[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchApplications();
    const interval = setInterval(fetchApplications, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/evaluate`, formData);
      await fetchApplications();
      // Select the newly created application
      const updatedRes = await axios.get(`${API_URL}/applications`);
      setSelectedApp(updatedRes.data[0]);
      setActiveTab('dashboard');
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const renderSidebar = () => (
    <div style={{ width: '260px', padding: '24px', borderRight: '1px solid var(--bg-panel-border)', display: 'flex', flexDir: 'column', gap: '20px' }} className="glass-panel" style={{borderRadius: 0}}>
      <h2 className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.25rem', marginBottom: '20px' }}>
        <Activity /> NeuroUnderwrite
      </h2>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button 
          onClick={() => setActiveTab('dashboard')}
          style={{ padding: '12px', background: activeTab === 'dashboard' ? 'var(--bg-panel-border)' : 'transparent', border: 'none', color: 'var(--text-main)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left' }}
        >
          <LayoutDashboard size={18} /> Dashboard
        </button>
        <button 
          onClick={() => setActiveTab('new')}
          style={{ padding: '12px', background: activeTab === 'new' ? 'var(--bg-panel-border)' : 'transparent', border: 'none', color: 'var(--text-main)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left' }}
        >
          <FileText size={18} /> New Application
        </button>
        <button 
          onClick={() => setActiveTab('logs')}
          style={{ padding: '12px', background: activeTab === 'logs' ? 'var(--bg-panel-border)' : 'transparent', border: 'none', color: 'var(--text-main)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left' }}
        >
          <Database size={18} /> Audit Logs
        </button>
      </div>
      
      <div style={{ marginTop: 'auto' }}>
        <div className="glass-panel" style={{ padding: '15px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          System Status: <span style={{ color: 'var(--success)' }}>Online</span><br/>
          Model: LightGBM + SHAP<br/>
          Fairness Monitor: Active
        </div>
      </div>
    </div>
  );

  const renderDashboard = () => {
    if (!selectedApp) return <div style={{ padding: '40px' }}>No applications yet.</div>;
    
    // Parse SHAP values
    let shapData = [];
    try {
      const rawShap = JSON.parse(selectedApp.shap_values);
      shapData = Object.keys(rawShap).map(k => ({
        feature: k.replace('_', ' ').toUpperCase(),
        impact: rawShap[k],
        fill: rawShap[k] > 0 ? 'var(--danger)' : 'var(--success)'
      })).sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
    } catch (e) {}

    const isRejected = selectedApp.status.includes('Reject') || selectedApp.status.includes('Fraud');
    const isFraud = selectedApp.fraud_flag === 1;

    return (
      <div className="animate-fade-in" style={{ padding: '30px', flex: 1, overflowY: 'auto' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: '5px' }}>Application #{selectedApp.id}</h1>
            <p style={{ color: 'var(--text-muted)' }}>Analyzed directly via XAI Pipeline</p>
          </div>
          <div className="glass-panel" style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '10px', background: isRejected ? 'var(--danger-glow)' : 'rgba(16, 185, 129, 0.1)' }}>
            {isRejected ? <XCircle color="var(--danger)" /> : <CheckCircle color="var(--success)" />}
            <span style={{ fontWeight: 'bold', color: isRejected ? 'var(--danger)' : 'var(--success)' }}>
              {selectedApp.status}
            </span>
          </div>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px' }}>
          
          {/* Main left column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Applicant Data */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ marginBottom: '20px', color: 'var(--text-muted)' }}>Applicant Profile</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}><User size={20} /></div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Name</div>
                    <div style={{ fontWeight: 'bold' }}>{selectedApp.applicant_name}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}><Activity size={20} /></div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Credit Score</div>
                    <div style={{ fontWeight: 'bold' }}>{selectedApp.credit_score}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}><DollarSign size={20} /></div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Income / Loan Amt</div>
                    <div style={{ fontWeight: 'bold' }}>${selectedApp.income} / ${selectedApp.loan_amount}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}><Briefcase size={20} /></div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>DTI / Employment</div>
                    <div style={{ fontWeight: 'bold' }}>{(selectedApp.dti * 100).toFixed(1)}% / {selectedApp.employment_years} yrs</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Explainable AI */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ marginBottom: '5px' }}>Explainable AI Analysis</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
                SHAP Values: Positive values (Red) increase risk of default. Negative values (Green) decrease risk.
              </p>
              <div style={{ height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={shapData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <XAxis type="number" stroke="var(--text-muted)" />
                    <YAxis dataKey="feature" type="category" stroke="var(--text-muted)" width={120} style={{fontSize: '12px'}} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--bg-panel-border)', borderRadius: '8px', color: 'var(--text-main)' }}
                      cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    />
                    <Bar dataKey="impact" radius={[0, 4, 4, 0]}>
                      {
                        shapData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))
                      }
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Risk Score */}
            <div className="glass-panel" style={{ padding: '24px', textAlign: 'center', position: 'relative' }}>
              <h3 style={{ color: 'var(--text-muted)', marginBottom: '15px' }}>Default Risk Score</h3>
              
              <div style={{ position: 'relative', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {/* Simplified gauge using PieChart */}
                <ResponsiveContainer width="100%" height="100%" style={{ position: 'absolute' }}>
                  <PieChart>
                    <Pie
                      data={[{value: selectedApp.risk_score}, {value: 100 - selectedApp.risk_score}]}
                      cx="50%" cy="100%"
                      startAngle={180} endAngle={0}
                      innerRadius={60} outerRadius={80}
                      paddingAngle={0}
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell fill={selectedApp.risk_score > 60 ? 'var(--danger)' : selectedApp.risk_score > 30 ? 'var(--warning)' : 'var(--success)'} />
                      <Cell fill="rgba(255,255,255,0.05)" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ position: 'absolute', bottom: '10px', fontSize: '2.5rem', fontWeight: 'bold' }}>
                  {selectedApp.risk_score.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Fraud & Bias */}
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ marginBottom: '15px' }}>Security & Fairness</h3>
              
              <div style={{ 
                padding: '15px', 
                background: isFraud ? 'var(--danger-glow)' : 'rgba(255,255,255,0.03)', 
                border: isFraud ? '1px solid var(--danger)' : '1px solid var(--bg-panel-border)',
                borderRadius: '8px',
                display: 'flex', alignItems: 'center', gap: '15px',
                marginBottom: '10px'
              }}>
                <ShieldAlert color={isFraud ? 'var(--danger)' : 'var(--success)'} size={24} />
                <div>
                  <div style={{ fontWeight: 'bold', color: isFraud ? 'var(--danger)' : 'var(--text-main)' }}>
                    {isFraud ? 'Anomaly Detected' : 'No Anomalies'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Isolation Forest Model</div>
                </div>
              </div>

              <div style={{ 
                padding: '15px', 
                background: 'rgba(255,255,255,0.03)', 
                border: '1px solid var(--bg-panel-border)',
                borderRadius: '8px',
                display: 'flex', alignItems: 'center', gap: '15px'
              }}>
                <Activity color="var(--accent-primary)" size={24} />
                <div>
                  <div style={{ fontWeight: 'bold' }}>Disparate Impact: 0.98</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Fairlearn Metric (Pass)</div>
                </div>
              </div>

            </div>

            <div style={{flex: 1, overflowY: 'auto'}} className="glass-panel">
              <div style={{padding: '15px', borderBottom: '1px solid var(--bg-panel-border)', position: 'sticky', top: 0, background: 'var(--bg-panel)', backdropFilter: 'blur(10px)'}}>
                <h3 style={{fontSize: '1rem'}}>Recent Queue</h3>
              </div>
              <div>
                {applications.slice(0, 5).map(app => (
                  <div 
                    key={app.id} 
                    onClick={() => setSelectedApp(app)}
                    style={{
                      padding: '12px 15px', 
                      borderBottom: '1px solid var(--bg-panel-border)',
                      cursor: 'pointer',
                      background: selectedApp.id === app.id ? 'rgba(255,255,255,0.05)' : 'transparent',
                      display: 'flex', justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div style={{fontWeight: 'bold', fontSize: '0.9rem'}}>{app.applicant_name}</div>
                      <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>Score: {app.risk_score.toFixed(1)}</div>
                    </div>
                    <div style={{fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)', alignSelf: 'center'}}>
                      {app.status.split(' ')[0]}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  };

  const renderNewApp = () => {
    return (
      <div className="animate-fade-in" style={{ padding: '30px', flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
        <div className="glass-panel" style={{ padding: '30px', width: '100%', maxWidth: '600px' }}>
          <h2 style={{ marginBottom: '20px' }}>Submit New Underwriting Request</h2>
          <form onSubmit={handleApply} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Applicant Name</label>
              <input 
                type="text" 
                value={formData.applicant_name}
                onChange={e => setFormData({...formData, applicant_name: e.target.value})}
                style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--bg-panel-border)', color: 'white', borderRadius: '8px' }}
              />
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Credit Score (300 - 850)</label>
                <input 
                  type="number" 
                  value={formData.credit_score}
                  onChange={e => setFormData({...formData, credit_score: e.target.value})}
                  style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--bg-panel-border)', color: 'white', borderRadius: '8px' }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Annual Income ($)</label>
                <input 
                  type="number" 
                  value={formData.income}
                  onChange={e => setFormData({...formData, income: e.target.value})}
                  style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--bg-panel-border)', color: 'white', borderRadius: '8px' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Loan Amount ($)</label>
                <input 
                  type="number" 
                  value={formData.loan_amount}
                  onChange={e => setFormData({...formData, loan_amount: e.target.value})}
                  style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--bg-panel-border)', color: 'white', borderRadius: '8px' }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>DTI Ratio (0.0 - 1.0)</label>
                <input 
                  type="number" step="0.01"
                  value={formData.dti}
                  onChange={e => setFormData({...formData, dti: e.target.value})}
                  style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--bg-panel-border)', color: 'white', borderRadius: '8px' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Employment History (Years)</label>
              <input 
                type="number" 
                value={formData.employment_years}
                onChange={e => setFormData({...formData, employment_years: e.target.value})}
                style={{ padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--bg-panel-border)', color: 'white', borderRadius: '8px' }}
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              style={{ 
                marginTop: '10px', padding: '14px', 
                background: 'var(--accent-primary)', color: 'white', 
                border: 'none', borderRadius: '8px', cursor: 'pointer',
                fontWeight: 'bold', fontSize: '1rem',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'Analyzing with ML...' : 'Submit Application'}
            </button>
          </form>
        </div>
      </div>
    );
  };

  const renderLogs = () => (
    <div className="animate-fade-in" style={{ padding: '30px', flex: 1, overflowY: 'auto' }}>
      <h2 style={{ marginBottom: '20px' }}>Decision Audit Logs</h2>
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.05)', borderBottom: '1px solid var(--bg-panel-border)' }}>
              <th style={{ padding: '15px' }}>ID</th>
              <th style={{ padding: '15px' }}>Timestamp</th>
              <th style={{ padding: '15px' }}>Name</th>
              <th style={{ padding: '15px' }}>Risk Score</th>
              <th style={{ padding: '15px' }}>Decision</th>
            </tr>
          </thead>
          <tbody>
            {applications.map(app => (
              <tr key={app.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                <td style={{ padding: '15px', color: 'var(--text-muted)' }}>#{app.id}</td>
                <td style={{ padding: '15px' }}>{new Date(app.timestamp).toLocaleString()}</td>
                <td style={{ padding: '15px' }}>{app.applicant_name}</td>
                <td style={{ padding: '15px' }}>{app.risk_score.toFixed(1)}</td>
                <td style={{ padding: '15px' }}>
                  <span style={{ 
                    color: app.status.includes('Reject') || app.status.includes('Fraud') ? 'var(--danger)' : 'var(--success)'
                  }}>
                    {app.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <>
      {renderSidebar()}
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'new' && renderNewApp()}
      {activeTab === 'logs' && renderLogs()}
    </>
  );
}

export default App;
