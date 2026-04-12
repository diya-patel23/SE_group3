import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';

const VideoCall = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const containerRef = useRef(null);
  const zpRef = useRef(null);

  const userName = userProfile?.profile?.name || userProfile?.name || 'User';
  const userID = userProfile?._id || `user_${Date.now()}`;

  useEffect(() => {
    // Prevent multiple initializations
    if (!containerRef.current || zpRef.current) return;

    // Small delay to ensure the container is fully rendered and attached to DOM
    // This helps avoid the "createSpan of null" error in Zego SDK
    const timer = setTimeout(async () => {
      try {
        if (!containerRef.current) return;

        const appID = parseInt(import.meta.env.VITE_ZEGO_APP_ID) || 0;
        const serverSecret = import.meta.env.VITE_ZEGO_SERVER_SECRET || '';

        if (!appID || !serverSecret) {
          console.error('ZegoCloud credentials not configured.');
          return;
        }

        const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
          appID,
          serverSecret,
          roomId,
          userID,
          userName
        );

        const zp = ZegoUIKitPrebuilt.create(kitToken);
        zpRef.current = zp;

        zp.joinRoom({
          container: containerRef.current,
          scenario: {
            mode: ZegoUIKitPrebuilt.OneONoneCall,
          },
          showPreJoinView: true,
          turnOnMicrophoneWhenJoining: true,
          turnOnCameraWhenJoining: true,
          showScreenSharingButton: true,
          showRoomTimer: true,
          onLeaveRoom: () => {
            navigate(-1);
          },
        });
      } catch (err) {
        console.error('ZegoCloud initialization error:', err);
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      if (zpRef.current) {
        try {
          zpRef.current.destroy();
        } catch (e) {
          console.error('Error destroying Zego instance:', e);
        }
        zpRef.current = null;
      }
    };
  }, [roomId, userID, userName, navigate]);

  return (
    <div className="min-h-screen bg-[#1a1a2e]">
      {(!parseInt(import.meta.env.VITE_ZEGO_APP_ID) || !import.meta.env.VITE_ZEGO_SERVER_SECRET) ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="card p-8 max-w-md text-center">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-2">Video Call Not Configured</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-4">
              Please configure ZegoCloud credentials in your <code className="bg-gray-100 dark:bg-gray-800 px-1 rounded">.env</code> file:
            </p>
            <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-3 text-left text-xs font-mono text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">
              <p>VITE_ZEGO_APP_ID=your_app_id</p>
              <p>VITE_ZEGO_SERVER_SECRET=your_secret</p>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-3">
              Get free credentials at <a href="https://console.zegocloud.com" target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">console.zegocloud.com</a>
            </p>
            <button onClick={() => navigate(-1)} className="mt-4 px-6 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm font-medium hover:bg-[var(--color-primary-dark)] transition-colors">
              Go Back
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          style={{ width: '100vw', height: '100vh' }}
        />
      )}
    </div>
  );
};

export default VideoCall;
