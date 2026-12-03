export type VideoSourceKind = 'local' | 'direct' | 'hls' | 'dash' | 'youtube' | 'vimeo' | 'dailymotion' | 'google-drive' | 'archive' | 'embed' | 'webpage' | 'unsupported';
export type MediaSource = { type: 'url' | 'local'; url: string; title: string; kind?: VideoSourceKind; provider?: string; externalUrl?: string; embedUrl?: string; videoId?: string; playlistId?: string; driveFileId?: string };
export type Participant = { id: string; name: string; isHost: boolean };
export type PlaybackState = { paused: boolean; currentTime: number; playbackRate: number; updatedAt: number };
export type RoomState = { id: string; hostName: string; media: MediaSource | null; playback: PlaybackState; participants: Participant[] };
export type ChatMessage = { id: string; senderId: string; senderName: string; text: string; createdAt: string };
