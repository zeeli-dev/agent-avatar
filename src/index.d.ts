import type { DetailedHTMLProps, HTMLAttributes } from 'react';

export type AvatarVariant =
  | 'bloop'
  | 'bean'
  | 'dewy'
  | 'starla'
  | 'petal'
  | 'lovey'
  | 'hexi'
  | 'squish'
  | 'berry'
  | 'peachy'
  | 'zesty'
  | 'melon'
  | 'piney'
  | 'avo'
  | 'dona'
  | 'scoop'
  | 'cuppy'
  | 'maca'
  | 'flan'
  | 'popsi'
  | 'telly'
  | 'gumbo'
  | 'tama'
  | 'rolo'
  | 'beat'
  | 'whirl'
  | 'puffy'
  | 'luma'
  | 'axo'
  | 'pinch'
  | 'wally'
  | 'shelly'
  | 'fuzz'
  | 'moss'
  | 'yeti'
  | 'batsy'
  | 'impy'
  | 'loot'
  | 'sunny'
  | 'luna'
  | 'zoomy'
  | 'ringo'
  | 'iris'
  | 'terra'
  | 'prickle'
  | 'shroom'
  | 'helio'
  | 'dotty'
  | 'flutter'
  | 'sprout'
  | 'mochi'
  | 'byte'
  | 'orbit'
  | 'teddy'
  | 'pip'
  | 'kero'
  | 'boo'
  | 'neko'
  | 'rex'
  | 'boba'
  | 'octo'
  | 'buzz'
  | 'nimbus'
  | 'toasty'
  | 'quack'
  | 'zorp'
  | 'turbo'
  | 'ember'
  | 'smokey'
  | 'pugsy'
  | 'spike'
  | 'glitch'
  | 'tagz'
  | 'chomp';
export type AvatarState = 'idle' | 'working' | 'attention' | 'done' | 'sleeping' | 'error';

/** The candy palette. Every character can wear any of these. */
export type AvatarColor =
  | 'cherry'
  | 'tangerine'
  | 'honey'
  | 'lime'
  | 'clover'
  | 'aqua'
  | 'sky'
  | 'indigo'
  | 'grape'
  | 'bubblegum'
  | 'cocoa'
  | 'cloud';

export type AvatarSet =
  | 'jellies'
  | 'fruit'
  | 'sweets'
  | 'bots'
  | 'reef'
  | 'monsters'
  | 'sky'
  | 'garden'
  | 'characters'
  | 'party'
  | 'wild'
  | 'edgy';

export interface Character {
  name: AvatarVariant;
  title: string;
  set: AvatarSet;
  description: string;
  /** The colour it wears unless told otherwise. */
  color: AvatarColor;
  /** Its second colour: one of the palette, or any `#rrggbb`. */
  accent: string;
}

export const STATES: AvatarState[];
export const VARIANTS: AvatarVariant[];
export const CHARACTERS: Record<AvatarVariant, Character>;
export const SETS: { id: AvatarSet; title: string }[];
/** Light, main and deep shade of every colour. */
export const COLORS: Record<AvatarColor, [string, string, string]>;
/**
 * Gets the drawing ready before there is an avatar to draw. True once pictures can move, false where there is no
 * graphics chip. The first use of a drawing program holds up the whole page for a moment, so ask for this while
 * nothing on it moves. Not needed otherwise: the first avatar does the same.
 */
export function getReady(): Promise<boolean>;
export class AgentAvatar extends HTMLElement {
  /** Says hello: a laugh, a wink, a wave, a twirl. The same as when the pointer arrives. */
  greet(): void;
}

export interface AgentAvatarProps {
  variant?: AvatarVariant;
  state?: AvatarState;
  /** Another colour from the palette. */
  color?: AvatarColor;
  /** `off` hides the corner badge, for pages that show the state themselves. */
  badge?: 'on' | 'off';
  /** It follows the pointer and sways a little all the time. For one or a few big avatars, not for a list. */
  watch?: '' | undefined;
  /**
   * Selector of the ancestor that counts as the avatar when hovered or pressed, such as the card it
   * stands on. Without it, only the avatar itself does.
   */
  area?: string;
  /** Pixels (number) or any CSS length. Numbers at 32 or below turn on lite mode. */
  size?: number | string;
  /** Accessible label. Defaults to "Agent <state>". */
  label?: string;
}

declare global {
  interface HTMLElementTagNameMap {
    'agent-avatar': AgentAvatar;
  }
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'agent-avatar': DetailedHTMLProps<HTMLAttributes<AgentAvatar>, AgentAvatar> & AgentAvatarProps;
    }
  }
}
