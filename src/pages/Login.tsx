import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Video } from 'lucide-react';
import { Logo } from '../components/ui';
import GoogleSignIn from '../components/GoogleSignIn';
import { useAuth } from '../lib/auth';
import { loginReturn } from '../lib/scheduling';
export default function Login() {
    const { user } = useAuth();
    const [search] = useSearchParams();
    const destination = loginReturn(search.get('returnTo'));
    if (user)
        return <Navigate to={destination} replace/>;
    return <main className="login-layout">
        <div className="login-story">
            <Logo light/>
            <div>
                <span className="eyebrow">A SPACE TO COME TOGETHER</span>
                <h1>Good to see you.<br />Even from here.</h1>
                <p>A familiar face. A fresh perspective.<br />A whole world of possibilities.</p>
                <div className="login-art">
                    <Video size={72}/>
                    <span className="orbit one"/>
                    <span className="orbit two"/>
                </div>
            </div>
            <small>JOIN MEETING · BY DEVTZ</small>
        </div>
        <div className="login-form-area">
            <Link to="/" className="text-link back-link"><ArrowLeft size={16}/> Back to home</Link>
            <div className="login-card">
                <span className="feature-icon">
                    <Video />
                </span>
                <h2>Your next conversation awaits.</h2>
                <p>Sign in with your Google account to create rooms, schedule meetings and bring your people together.</p>
                <GoogleSignIn />
                <small>By continuing, you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.</small>
                <div className="login-security">
                    <ShieldCheck size={17}/>
                    <span>Secure sign-in with Google. We never see or store your Google password.</span>
                </div>
                <p className="guest-hint">Joining someone else? <Link to="/#join">Use their meeting link</Link>. No account required.</p>
            </div>
        </div>
    </main>;
}
