import React, { useState } from 'react';
import { View, Pressable, StyleSheet, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlayerStore } from '../../store/playerStore';
import { useMusicStore } from '../../store/musicStore';
import { playerAccount } from '../../systems/social/playerAccount';
import { postFromPhone } from '../../systems/social/postFromPhone';
import { COLORS, FONTS, GRADIENTS, RADIUS, SPACING } from '../../constants/theme';
import { Text } from '../ui/Typography';
import { Avatar } from '../phone/Avatar';
import { Icon } from '../kit/Icon';

interface Props {
  /** Bumped to open the composer from elsewhere (Career's "Promote"). */
  openSignal?: string;
  /** Opens VibeGram, where posts carry photos. */
  onPhotos: () => void;
}

const MAX = 280;

/**
 * "What's on your mind?": the artist's own post box. Tap it and it opens
 * into a text field; Post sends it to Chirp, where the internet answers
 * (likes, replies and quotes arrive over the next hours, like any post).
 */
export function Composer({ openSignal, onPhotos }: Props) {
  const player = usePlayerStore((s) => s.player);
  const discography = useMusicStore((s) => s.discography);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [posted, setPosted] = useState(false);
  const latestTitle = discography[0]?.title ?? null;

  // Opened from elsewhere (a new signal): start the post about the newest song.
  const [signal, setSignal] = useState<string | undefined>(undefined);
  if (openSignal !== signal) {
    setSignal(openSignal);
    if (openSignal) {
      setOpen(true);
      setPosted(false);
      if (!text && latestTitle) setText(`"${latestTitle}" is out now. Go run it up 🎧`);
    }
  }

  if (!player) return null;

  const send = async () => {
    const caption = text.trim();
    if (!caption || sending) return;
    setSending(true);
    const account = playerAccount(player, 'chirper', discography).account;
    const r = await postFromPhone({ platform: 'chirper', account, caption, picks: [] });
    setSending(false);
    if (r.ok) {
      setText('');
      setOpen(false);
      setPosted(true);
    }
  };

  if (!open) {
    return (
      <View>
        <Pressable
          onPress={() => {
            setOpen(true);
            setPosted(false);
          }}
          accessibilityRole="button"
          accessibilityLabel="Write a post"
        >
          {({ pressed }) => (
            <View style={[styles.row, pressed && styles.pressed]}>
              <Avatar id="player" name={player.artistName} size={40} />
              <Text numberOfLines={1} style={styles.placeholder}>
                What’s on your mind?
              </Text>
              <SendKnob />
            </View>
          )}
        </Pressable>
        {posted ? (
          <Text variant="caption" color={COLORS.positive} style={styles.note}>
            Posted to Chirp. The replies are coming in.
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.open}>
      <View style={styles.openHead}>
        <Avatar id="player" name={player.artistName} size={40} />
        <TextInput
          value={text}
          onChangeText={(t) => setText(t.slice(0, MAX))}
          placeholder="What’s on your mind?"
          placeholderTextColor={COLORS.textMuted}
          multiline
          autoFocus
          style={styles.input}
          selectionColor={COLORS.primaryLight}
        />
      </View>
      <View style={styles.tools}>
        <Pressable onPress={onPhotos} hitSlop={8} style={styles.tool} accessibilityRole="button" accessibilityLabel="Post photos on VibeGram">
          <Icon name="image-outline" size={20} color={COLORS.primaryLight} />
          <Text style={styles.toolText}>Photo</Text>
        </Pressable>
        <Text style={styles.counter}>{`${text.length}/${MAX}`}</Text>
        <View style={styles.flex} />
        <Pressable onPress={() => setOpen(false)} hitSlop={8} accessibilityRole="button">
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Pressable onPress={() => void send()} disabled={!text.trim() || sending} accessibilityRole="button" accessibilityLabel="Post">
          {({ pressed }) => (
            <View style={[styles.post, (!text.trim() || sending) && styles.postOff, pressed && styles.pressed]}>
              <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
              <Text style={styles.postText}>{sending ? 'Posting…' : 'Post'}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}

/** The round purple button on the post box. */
function SendKnob() {
  return (
    <View style={styles.knob}>
      <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.knobRound]} />
      <Icon name="chevron-forward" size={20} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  placeholder: { flex: 1, color: COLORS.textSecondary, fontFamily: FONTS.families.body['400'], fontSize: 14.5, lineHeight: 20 },
  knob: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  knobRound: { borderRadius: 19 },
  note: { marginTop: SPACING.sm, marginLeft: SPACING.xs },
  open: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderLight,
  },
  openHead: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md },
  input: {
    flex: 1,
    minHeight: 72,
    maxHeight: 160,
    color: COLORS.text,
    fontFamily: FONTS.families.body['400'],
    fontSize: 15.5,
    lineHeight: 22,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  tools: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.sm },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  toolText: { color: COLORS.primaryLight, fontFamily: FONTS.families.body['600'], fontSize: 13, lineHeight: 17 },
  counter: { color: COLORS.textMuted, fontFamily: FONTS.families.body['500'], fontSize: 12, lineHeight: 16 },
  cancel: { color: COLORS.textSecondary, fontFamily: FONTS.families.body['500'], fontSize: 14, lineHeight: 18 },
  post: { height: 36, paddingHorizontal: 20, borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  postOff: { opacity: 0.45 },
  postText: { color: '#FFFFFF', fontFamily: FONTS.families.body['600'], fontSize: 14, lineHeight: 18 },
});
