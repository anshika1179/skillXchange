import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Room, RoomEvent, Track } from 'livekit-client';
import PageShell from '../components/layout/PageShell';
import Button from '../components/common/Button';
import api from '../api/axios';

function formatElapsed(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function MicIcon({ muted }) {
  return muted ? (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8M3 3l18 18" />
    </svg>
  ) : (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
    </svg>
  );
}

function CameraIcon({ off }) {
  return off ? (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10M1 1l22 22" />
    </svg>
  ) : (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
  );
}

function ScreenShareIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8M12 17v4M12 13V7M9 10l3-3 3 3" />
    </svg>
  );
}

function LeaveIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91M23 1L1 23" />
    </svg>
  );
}

export default function TrialCall() {
  const [searchParams] = useSearchParams();
  const requestedSessionId = searchParams.get('sessionId') || '';

  const [checking, setChecking] = useState(true);
  const [access, setAccess] = useState(null);
  const [state, setState] = useState('idle'); // idle | connecting | connected
  const [error, setError] = useState('');
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [hasRemoteScreen, setHasRemoteScreen] = useState(false);
  const [hasRemoteParticipant, setHasRemoteParticipant] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const roomRef = useRef(null);
  const localVideoRef = useRef(null);
  const localScreenRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteScreenRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const activeScreenShare = hasRemoteScreen || isScreenSharing;

  const detachMedia = () => {
    for (const ref of [localVideoRef, localScreenRef, remoteVideoRef, remoteScreenRef, remoteAudioRef]) {
      if (ref.current) ref.current.srcObject = null;
    }
  };

  const leaveCall = async () => {
    const room = roomRef.current;
    roomRef.current = null;
    if (room) {
      try {
        await room.disconnect();
      } catch {
        // ignore disconnect errors
      }
    }
    detachMedia();
    setHasRemoteVideo(false);
    setHasRemoteScreen(false);
    setHasRemoteParticipant(false);
    setIsScreenSharing(false);
    setMicEnabled(true);
    setCameraEnabled(true);
    setElapsedSeconds(0);
    setState('idle');
  };

  useEffect(() => {
    if (state !== 'connected') return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [state]);

  useEffect(() => {
    let active = true;
    const params = requestedSessionId ? { sessionId: requestedSessionId } : undefined;
    api
      .get('/trial-video/status', { params })
      .then((res) => {
        if (active) setAccess(res.data);
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Could not verify payment status for this call.';
        setAccess({ allowed: false, reason: msg });
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
      const room = roomRef.current;
      roomRef.current = null;
      if (room) {
        room.disconnect().catch(() => {});
      }
    };
  }, [requestedSessionId]);

  const joinCall = async () => {
    setError('');
    setState('connecting');

    try {
      const payload = requestedSessionId
        ? { sessionId: requestedSessionId }
        : access?.sessionId
        ? { sessionId: access.sessionId }
        : {};
      const { data } = await api.post('/trial-video/join', payload);

      const room = new Room();
      roomRef.current = room;

      room.on(RoomEvent.ParticipantConnected, () => {
        setHasRemoteParticipant(true);
      });

      room.on(RoomEvent.ParticipantDisconnected, () => {
        setHasRemoteParticipant(room.remoteParticipants.size > 0);
        setHasRemoteVideo(false);
        setHasRemoteScreen(false);
      });

      room.on(RoomEvent.TrackSubscribed, (track) => {
        setHasRemoteParticipant(true);
        if (track.kind === Track.Kind.Audio && remoteAudioRef.current) {
          track.attach(remoteAudioRef.current);
          return;
        }
        if (track.kind === Track.Kind.Video) {
          if (track.source === Track.Source.ScreenShare && remoteScreenRef.current) {
            track.attach(remoteScreenRef.current);
            setHasRemoteScreen(true);
          } else if (remoteVideoRef.current) {
            track.attach(remoteVideoRef.current);
            setHasRemoteVideo(true);
          }
        }
      });

      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach();
        if (track.source === Track.Source.ScreenShare) {
          setHasRemoteScreen(false);
        } else if (track.kind === Track.Kind.Video) {
          setHasRemoteVideo(false);
        }
      });

      room.on(RoomEvent.LocalTrackPublished, (publication) => {
        if (publication.source === Track.Source.ScreenShare && publication.videoTrack && localScreenRef.current) {
          publication.videoTrack.attach(localScreenRef.current);
          setIsScreenSharing(true);
        }
      });

      room.on(RoomEvent.LocalTrackUnpublished, (publication) => {
        if (publication.source === Track.Source.ScreenShare) {
          if (localScreenRef.current) localScreenRef.current.srcObject = null;
          setIsScreenSharing(false);
        }
      });

      room.on(RoomEvent.Disconnected, () => {
        detachMedia();
        setHasRemoteVideo(false);
        setHasRemoteScreen(false);
        setHasRemoteParticipant(false);
        setIsScreenSharing(false);
        setElapsedSeconds(0);
        setState('idle');
      });

      await room.connect(data.url, data.token);
      setHasRemoteParticipant(room.remoteParticipants.size > 0);
      await room.localParticipant.enableCameraAndMicrophone();

      const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
      if (camPub?.videoTrack && localVideoRef.current) {
        camPub.videoTrack.attach(localVideoRef.current);
      }

      setMicEnabled(true);
      setCameraEnabled(true);
      setElapsedSeconds(0);
      setState('connected');
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Could not start video call.';
      setError(msg);
      await leaveCall();
    }
  };

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room) return;
    const next = !micEnabled;
    await room.localParticipant.setMicrophoneEnabled(next);
    setMicEnabled(next);
  };

  const toggleCamera = async () => {
    const room = roomRef.current;
    if (!room) return;
    const next = !cameraEnabled;
    await room.localParticipant.setCameraEnabled(next);
    setCameraEnabled(next);
  };

  const toggleScreenShare = async () => {
    const room = roomRef.current;
    if (!room) return;
    setError('');
    try {
      const next = !isScreenSharing;
      await room.localParticipant.setScreenShareEnabled(next);
      setIsScreenSharing(next);
      if (next) {
        const pub = room.localParticipant.getTrackPublication(Track.Source.ScreenShare);
        if (pub?.videoTrack && localScreenRef.current) {
          pub.videoTrack.attach(localScreenRef.current);
        }
      } else if (localScreenRef.current) {
        localScreenRef.current.srcObject = null;
      }
    } catch (err) {
      // User cancelling the browser screen picker throws NotAllowedError
      if (err?.name !== 'NotAllowedError') {
        setError(err?.message || 'Could not toggle screen sharing.');
      }
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl space-y-4">
        {checking ? (
          <div className="rounded-card border border-charcoal/15 bg-offwhite p-6 text-sm text-charcoal/60">
            Checking session and payment status...
          </div>
        ) : !access?.allowed ? (
          <div className="space-y-3 rounded-card border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            <h1 className="text-lg font-semibold">Payment required to join</h1>
            <p>{access?.reason || 'Complete a session payment first to unlock video calling.'}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="outline" to="/search">
                Find a Mentor
              </Button>
              <Button variant="ghost" to="/sessions">
                View My Sessions
              </Button>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-zinc-950 text-white shadow-xl">
            {/* Top meeting bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <div>
                  <h1 className="text-sm font-semibold text-white">
                    {access.skillTitle || 'Live Session'}
                  </h1>
                  <p className="text-[11px] text-zinc-400">
                    {state === 'connected'
                      ? `Live · ${formatElapsed(elapsedSeconds)}`
                      : 'Ready to join'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {activeScreenShare && (
                  <span className="rounded-full bg-sky-500/20 px-2.5 py-1 font-medium text-sky-300">
                    {hasRemoteScreen ? 'Participant sharing screen' : 'You are sharing your screen'}
                  </span>
                )}
                <Link
                  to={access.sessionId ? `/sessions/${access.sessionId}` : '/sessions'}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
                >
                  Session details
                </Link>
              </div>
            </div>

            {error && (
              <div className="border-b border-red-500/30 bg-red-950/60 px-5 py-2 text-xs font-medium text-red-200">
                {error}
              </div>
            )}

            {/* Video Stage */}
            <div className="relative p-4">
              {state !== 'connected' ? (
                <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                    <CameraIcon off={false} />
                  </div>
                  <div className="max-w-md space-y-1">
                    <h2 className="text-xl font-semibold">Ready to join?</h2>
                    <p className="text-sm text-zinc-400">
                      Your payment is verified. Join now to test your camera, microphone, and
                      screen sharing with the other participant.
                    </p>
                  </div>
                  <Button
                    onClick={joinCall}
                    loading={state === 'connecting'}
                    className="bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
                  >
                    {state === 'connecting' ? 'Joining call...' : 'Join call now'}
                  </Button>
                </div>
              ) : activeScreenShare ? (
                /* Google Meet Presentation Layout */
                <div className="grid gap-3 lg:grid-cols-[1fr_260px]">
                  <div className="relative aspect-video overflow-hidden rounded-xl bg-black ring-1 ring-sky-500/40">
                    <video
                      ref={remoteScreenRef}
                      autoPlay
                      playsInline
                      className={`h-full w-full object-contain ${hasRemoteScreen ? '' : 'hidden'}`}
                    />
                    <video
                      ref={localScreenRef}
                      autoPlay
                      muted
                      playsInline
                      className={`h-full w-full object-contain ${!hasRemoteScreen && isScreenSharing ? '' : 'hidden'}`}
                    />
                    <span className="absolute left-3 top-3 rounded-md bg-black/70 px-2.5 py-1 text-xs font-medium text-sky-300 backdrop-blur-sm">
                      {hasRemoteScreen ? 'Shared Screen' : 'Your Screen (Sharing)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
                    <div className="relative aspect-video overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/10">
                      <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        className={`h-full w-full object-cover ${hasRemoteVideo ? '' : 'hidden'}`}
                      />
                      {!hasRemoteVideo && (
                        <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                          {hasRemoteParticipant ? 'Camera off' : 'Waiting...'}
                        </div>
                      )}
                      <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[11px]">
                        Other participant
                      </span>
                    </div>

                    <div className="relative aspect-video overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/10">
                      <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className={`h-full w-full object-cover ${cameraEnabled ? '' : 'hidden'}`}
                      />
                      {!cameraEnabled && (
                        <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                          Camera off
                        </div>
                      )}
                      <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[11px]">
                        You {!micEnabled ? '(Muted)' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Google Meet Standard Layout with PiP self-view */
                <div className="relative aspect-video max-h-[68vh] w-full overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/10">
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className={`h-full w-full object-cover ${hasRemoteVideo ? '' : 'hidden'}`}
                  />
                  {!hasRemoteVideo && (
                    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-800 text-lg font-semibold text-zinc-300">
                        {hasRemoteParticipant ? 'Cam' : '...'}
                      </div>
                      <p className="text-sm text-zinc-400">
                        {hasRemoteParticipant
                          ? 'Participant has their camera turned off.'
                          : 'Waiting for the other participant to join...'}
                      </p>
                    </div>
                  )}
                  <span className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium backdrop-blur-sm">
                    Other participant
                  </span>

                  {/* Self-view Picture-in-Picture */}
                  <div className="absolute bottom-3 right-3 h-28 w-44 overflow-hidden rounded-xl bg-zinc-800 shadow-lg ring-2 ring-white/20 sm:h-36 sm:w-56">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className={`h-full w-full object-cover ${cameraEnabled ? '' : 'hidden'}`}
                    />
                    {!cameraEnabled && (
                      <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                        Camera off
                      </div>
                    )}
                    <span className="absolute bottom-1.5 left-2 rounded bg-black/65 px-1.5 py-0.5 text-[10px]">
                      You {!micEnabled ? '(Muted)' : ''}
                    </span>
                  </div>
                </div>
              )}

              <audio ref={remoteAudioRef} autoPlay />
            </div>

            {/* Google Meet Floating Bottom Control Bar */}
            {state === 'connected' && (
              <div className="flex items-center justify-center gap-3 border-t border-white/10 bg-zinc-950/95 px-4 py-4">
                <button
                  type="button"
                  onClick={toggleMic}
                  title={micEnabled ? 'Mute microphone' : 'Unmute microphone'}
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                    micEnabled
                      ? 'bg-zinc-800 text-white hover:bg-zinc-700'
                      : 'bg-red-600 text-white hover:bg-red-500'
                  }`}
                >
                  <MicIcon muted={!micEnabled} />
                </button>

                <button
                  type="button"
                  onClick={toggleCamera}
                  title={cameraEnabled ? 'Turn off camera' : 'Turn on camera'}
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                    cameraEnabled
                      ? 'bg-zinc-800 text-white hover:bg-zinc-700'
                      : 'bg-red-600 text-white hover:bg-red-500'
                  }`}
                >
                  <CameraIcon off={!cameraEnabled} />
                </button>

                <button
                  type="button"
                  onClick={toggleScreenShare}
                  title={isScreenSharing ? 'Stop sharing screen' : 'Share your screen'}
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                    isScreenSharing
                      ? 'bg-sky-500 text-white hover:bg-sky-400'
                      : 'bg-zinc-800 text-white hover:bg-zinc-700'
                  }`}
                >
                  <ScreenShareIcon />
                </button>

                <button
                  type="button"
                  onClick={leaveCall}
                  title="Leave call"
                  className="flex h-12 items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-500"
                >
                  <LeaveIcon />
                  <span className="hidden sm:inline">Leave</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
}
