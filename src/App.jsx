import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { Briefcase, User, Building, MapPin, Globe, Loader2, LogOut, ArrowRight, Upload, CheckCircle, FileText, DollarSign } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// --- 1. CONFIGURATION ---
const SUPABASE_URL = 'https://xjsduwkbtkjhtqawjlnz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhqc2R1d2tidGtqaHRxYXdqbG56Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4MTYxNDQsImV4cCI6MjA4NjM5MjE0NH0.UVBkUdIlKzeNgugCC4188OptDGN6g-0kCz0hdmHkrq4';

// Initialize Supabase directly (Safety check removed)
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// PDF Worker Setup
if (pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

// --- 2. HELPERS ---
const processResume = async (file) => {
  const base64Data = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
  });
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument(arrayBuffer).promise;
  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    fullText += textContent.items.map(item => item.str).join(" ") + " ";
  }
  return {
    fileData: base64Data,
    skills: ['React', 'Node', 'Sales', 'Marketing', 'Design', 'Management', 'Python', 'SQL'].filter(s => fullText.includes(s))
  };
};

// --- 3. COMPONENTS ---

const Navbar = ({ session }) => {
  const navigate = useNavigate();
  return (
    <nav className="bg-slate-900 text-white p-4 sticky top-0 z-50 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold flex items-center gap-2 text-blue-400">
          <Briefcase size={24} /> NexusATS
        </Link>
        <div className="flex gap-4">
          {session ? (
            <button onClick={async () => { await supabase.auth.signOut(); navigate('/auth'); }} className="flex items-center gap-2 text-sm hover:text-red-400">
              <LogOut size={16}/> Logout
            </button>
          ) : (
            <Link to="/auth" className="text-sm bg-blue-600 px-4 py-2 rounded hover:bg-blue-700">Login</Link>
          )}
        </div>
      </div>
    </nav>
  );
};

const AuthPage = () => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) alert(error.message);
      else alert("Success! Please check your email to confirm.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert(error.message);
      else navigate('/');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white p-8 rounded-xl shadow-lg w-96">
        <h2 className="text-2xl font-bold mb-6 text-center">{isSignUp ? 'Create Account' : 'Welcome Back'}</h2>
        <form onSubmit={handleAuth} className="space-y-4">
          <input className="w-full border p-3 rounded" type="email" placeholder="Email" onChange={e => setEmail(e.target.value)} />
          <input className="w-full border p-3 rounded" type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} />
          <button disabled={loading} className="w-full bg-slate-900 text-white py-3 rounded font-bold">
            {loading ? <Loader2 className="animate-spin mx-auto"/> : (isSignUp ? 'Sign Up' : 'Login')}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-blue-600 cursor-pointer" onClick={() => setIsSignUp(!isSignUp)}>
          {isSignUp ? "Have an account? Login" : "Need an account? Sign Up"}
        </p>
      </div>
    </div>
  );
};

const Onboarding = ({ session }) => {
  const [role, setRole] = useState(null);
  const [formData, setFormData] = useState({});

  const handleSubmit = async () => {
    // 1. Create Role Entry
    await supabase.from('user_roles').insert([{ id: session.user.id, role, email: session.user.email }]);
    
    // 2. Create Profile Entry
    if (role === 'recruiter') {
      await supabase.from('companies').insert([{ owner_id: session.user.id, name: formData.name || 'My Company', ...formData }]);
    } else {
      await supabase.from('applicants').insert([{ id: session.user.id, full_name: formData.full_name || 'New User', ...formData }]);
    }
    window.location.reload();
  };

  if (!role) return (
    <div className="p-10 text-center">
      <h1 className="text-3xl font-bold mb-8">Select Account Type</h1>
      <div className="flex justify-center gap-6">
        <button onClick={() => setRole('applicant')} className="p-6 border rounded-xl hover:bg-blue-50">
          <User size={48} className="mx-auto mb-2 text-blue-600"/> Candidate
        </button>
        <button onClick={() => setRole('recruiter')} className="p-6 border rounded-xl hover:bg-blue-50">
          <Building size={48} className="mx-auto mb-2 text-blue-600"/> Company
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-10 max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4">Complete Profile</h2>
      <div className="space-y-4">
        {role === 'recruiter' ? (
          <>
            <input className="w-full border p-3 rounded" placeholder="Company Name" onChange={e => setFormData({...formData, name: e.target.value})} />
            <input className="w-full border p-3 rounded" placeholder="Location" onChange={e => setFormData({...formData, location: e.target.value})} />
            <input className="w-full border p-3 rounded" placeholder="Website" onChange={e => setFormData({...formData, website: e.target.value})} />
            <textarea className="w-full border p-3 rounded" placeholder="Description" onChange={e => setFormData({...formData, description: e.target.value})} />
          </>
        ) : (
          <>
            <input className="w-full border p-3 rounded" placeholder="Full Name" onChange={e => setFormData({...formData, full_name: e.target.value})} />
            <input className="w-full border p-3 rounded" placeholder="Job Title (e.g. Designer)" onChange={e => setFormData({...formData, headline: e.target.value})} />
            <input className="w-full border p-3 rounded" placeholder="Phone Number" onChange={e => setFormData({...formData, phone: e.target.value})} />
            <textarea className="w-full border p-3 rounded" placeholder="Bio" onChange={e => setFormData({...formData, bio: e.target.value})} />
          </>
        )}
        <button onClick={handleSubmit} className="w-full bg-green-600 text-white py-3 rounded font-bold">Save & Continue</button>
      </div>
    </div>
  );
};

// --- DASHBOARDS ---

const RecruiterDashboard = ({ session }) => {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [apps, setApps] = useState([]);
  const [newJob, setNewJob] = useState({});

  useEffect(() => {
    const load = async () => {
      const { data: c } = await supabase.from('companies').select('*').eq('owner_id', session.user.id).single();
      if(c) {
        setCompany(c);
        const { data: j } = await supabase.from('jobs').select('*').eq('company_id', c.id);
        setJobs(j || []);
        if (j && j.length > 0) {
          const { data: a } = await supabase.from('applications').select('*, applicants(*)').in('job_id', j.map(x=>x.id));
          setApps(a || []);
        }
      }
    };
    load();
  }, []);

  const postJob = async (e) => {
    e.preventDefault();
    await supabase.from('jobs').insert([{ company_id: company.id, ...newJob }]);
    window.location.reload();
  };

  if(!company) return <div className="p-10">Loading Company...</div>;

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="bg-white p-6 rounded-xl shadow h-fit">
        <h2 className="font-bold text-lg mb-4">Post a Job</h2>
        <form onSubmit={postJob} className="space-y-3">
          <input className="w-full border p-2 rounded" placeholder="Job Title" onChange={e => setNewJob({...newJob, title: e.target.value})} />
          <input className="w-full border p-2 rounded" placeholder="Salary (e.g. $100k)" onChange={e => setNewJob({...newJob, salary_range: e.target.value})} />
          <input className="w-full border p-2 rounded" placeholder="Location" onChange={e => setNewJob({...newJob, location: e.target.value})} />
          <input className="w-full border p-2 rounded" placeholder="Type (Full-time)" onChange={e => setNewJob({...newJob, type: e.target.value})} />
          <textarea className="w-full border p-2 rounded" placeholder="Description" onChange={e => setNewJob({...newJob, description: e.target.value})} />
          <button className="w-full bg-slate-900 text-white py-2 rounded">Post</button>
        </form>
      </div>
      <div className="md:col-span-2">
        <h2 className="font-bold text-2xl mb-4">Applications</h2>
        {apps.map(app => (
          <div key={app.id} className="bg-white p-4 rounded-xl shadow mb-4 border">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold">{app.applicants?.full_name}</h3>
                <p className="text-sm text-slate-500">{app.applicants?.headline}</p>
                {app.ai_data && (
                  <p className="text-xs text-slate-400 mt-1">Skills: {app.ai_data.skills?.join(', ')}</p>
                )}
              </div>
              <a href={app.resume_snapshot} download="resume.pdf" className="text-blue-600 text-sm border px-3 py-1 rounded hover:bg-blue-50">Download Resume</a>
            </div>
          </div>
        ))}
        {apps.length === 0 && <p className="text-slate-500">No applications yet.</p>}
      </div>
    </div>
  );
};

const ApplicantDashboard = ({ session }) => {
  const [jobs, setJobs] = useState([]);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const load = async () => {
      const { data: p } = await supabase.from('applicants').select('*').eq('id', session.user.id).single();
      setProfile(p);
      const { data: j } = await supabase.from('jobs').select('*, companies(*)');
      setJobs(j || []);
    };
    load();
  }, []);

  const uploadResume = async (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const aiData = await processResume(file);
    await supabase.from('applicants').update({ resume_url: aiData.fileData, skills: aiData.skills }).eq('id', session.user.id);
    window.location.reload();
  };

  const apply = async (jobId) => {
    if(!profile.resume_url) return alert("Upload resume first!");
    await supabase.from('applications').insert([{ 
      job_id: jobId, 
      applicant_id: session.user.id, 
      resume_snapshot: profile.resume_url,
      ai_data: { skills: profile.skills }
    }]);
    alert("Applied!");
  };

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="bg-white p-6 rounded-xl shadow h-fit">
        <h2 className="font-bold text-lg mb-4">My Profile</h2>
        {profile && (
          <>
            <p className="font-bold">{profile.full_name}</p>
            <p className="text-slate-500 mb-4">{profile.headline}</p>
            <div className="border-t pt-4">
              <p className="font-bold text-sm mb-2">Resume</p>
              {profile.resume_url ? <p className="text-green-600 text-sm flex gap-1"><CheckCircle size={14}/> Uploaded</p> : 
                <div className="border-2 border-dashed p-4 rounded text-center cursor-pointer relative hover:bg-slate-50">
                  <input type="file" onChange={uploadResume} className="absolute inset-0 opacity-0 cursor-pointer" />
                  <span className="text-xs text-slate-500">Click to Upload PDF</span>
                </div>
              }
            </div>
            {profile.skills && (
               <div className="mt-4 flex flex-wrap gap-1">
                 {profile.skills.map(s => <span key={s} className="text-xs bg-slate-100 px-2 py-1 rounded">{s}</span>)}
               </div>
            )}
          </>
        )}
      </div>
      <div className="md:col-span-2">
        <h2 className="font-bold text-2xl mb-4">Job Feed</h2>
        {jobs.map(job => (
          <div key={job.id} className="bg-white p-6 rounded-xl shadow mb-4 border hover:border-blue-400 transition">
            <h3 className="font-bold text-xl">{job.title}</h3>
            <p className="text-slate-500 text-sm mb-2">{job.companies?.name} • {job.location}</p>
            <div className="flex gap-2 text-xs text-slate-400 mb-4">
               <span>{job.type}</span> • <span>{job.salary_range}</span>
            </div>
            <button onClick={() => apply(job.id)} className="bg-blue-600 text-white px-4 py-2 rounded">Apply</button>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- MAIN ROUTER ---

const AppContent = ({ session }) => {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkRole = async () => {
      const { data } = await supabase.from('user_roles').select('role').eq('id', session.user.id).single();
      if (data) setRole(data.role);
      setLoading(false);
    };
    checkRole();
  }, []);

  if (loading) return <div className="p-20 text-center">Loading Profile...</div>;
  if (!role) return <Onboarding session={session} />;
  return role === 'recruiter' ? <RecruiterDashboard session={session} /> : <ApplicantDashboard session={session} />;
};

function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => subscription.unsubscribe();
  }, []);

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar session={session} />
        <Routes>
          <Route path="/" element={session ? <AppContent session={session} /> : (
            <div className="text-center p-20">
              <h1 className="text-5xl font-bold mb-6">NexusATS</h1>
              <Link to="/auth" className="bg-blue-600 text-white px-8 py-3 rounded font-bold">Get Started</Link>
            </div>
          )} />
          <Route path="/auth" element={<AuthPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;