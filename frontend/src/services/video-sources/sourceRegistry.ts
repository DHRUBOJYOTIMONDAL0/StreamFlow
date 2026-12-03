import type { SourceProvider } from './sourceTypes';
import { youtubeProvider } from './providers/youtubeProvider';
import { vimeoProvider } from './providers/vimeoProvider';
import { dailymotionProvider } from './providers/dailymotionProvider';
import { directVideoProvider } from './providers/directVideoProvider';
import { hlsProvider } from './providers/hlsProvider';
import { dashProvider } from './providers/dashProvider';
import { genericEmbedProvider } from './providers/genericEmbedProvider';
export const sourceRegistry: SourceProvider[] = [youtubeProvider, vimeoProvider, dailymotionProvider, directVideoProvider, hlsProvider, dashProvider, genericEmbedProvider];
