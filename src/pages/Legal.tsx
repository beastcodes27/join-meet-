import { Link, useLocation } from 'react-router-dom';
import { Logo, Footer } from '../components/ui';
export default function Legal() {
    const privacy = useLocation().pathname === '/privacy';
    return <>
        <nav className="nav wrap">
            <Logo />
            <Link to="/">Back to home</Link>
        </nav>
        <main className="legal wrap">
            <span className="eyebrow">JOIN MEETING BY DEVTZ</span>
            <h1>
                {privacy ? 'Privacy notice' : 'Terms of use'}
            </h1>
            <p>This MVP is intended for a private beta. DevTZ must review these notices and provide an operator contact before public launch.</p>
            {privacy ? <>
                <h2>What the service processes</h2>
                <p>Signing in with Google shares your name, email address, and profile picture from your Google account. Join Meeting never receives your Google password. Meeting records include meeting titles, host identity, participant display names, admission decisions, and basic operational events.</p>
                <h2>Your meeting</h2>
                <p>Audio, video, and screen sharing are transmitted through the configured LiveKit service. This MVP does not record meetings. Chat is transmitted live and is not saved by the application. Participants can copy content on their own devices.</p>
                <h2>Sessions and service providers</h2>
                <p>Essential cookies keep your session and guest admission secure. LiveKit handles media transport. The configured deployments determine processing locations. Media uses transport encryption; this MVP does not provide end-to-end encryption.</p>
                <h2>Retention and requests</h2>
                <p>The operator must set retention periods and a contact for access or deletion requests before inviting public users. During the private beta, contact the person who invited you to request account or meeting data deletion.</p>
            </> : <>
                <h2>Use the service responsibly</h2>
                <p>Join only meetings you are invited to. Do not harass others, distribute unlawful content, or attempt to bypass access controls. Hosts are responsible for admitting guests and respecting participants’ privacy.</p>
                <h2>Private beta limitations</h2>
                <p>Availability and capacity are limited. Meetings can disconnect and chat messages are not retained. Do not use the beta for emergencies or situations requiring guaranteed availability.</p>
                <h2>Your account and meeting</h2>
                <p>Keep your Google account and meeting links secure. Hosts may remove participants or end meetings. DevTZ may suspend accounts that abuse the service. The operator must finalize jurisdiction, support contact, and service terms before public launch.</p>
            </>}
        </main>
        <Footer />
    </>;
}
