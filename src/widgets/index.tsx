import { jumpToMatchingSection } from '../jump';
import { declareIndexPlugin, MessagingEvents, ReactRNPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { INLINE_ROOTS_KEY, INLINE_VIEW_MESSAGE, InlineState, hostCSS, stateKey } from '../inline-state';

const LEGACY_POWERUP = 'clear_tree_inline';
const LEGACY_TAG_NAME = 'Clear Tree Inline';
const LOCATION = WidgetLocation.UnderRemEditor;
type Rem = NonNullable<Awaited<ReturnType<ReactRNPlugin['rem']['findOne']>>>;

async function onActivate(plugin: ReactRNPlugin) {
  type ViewAction = 'enable' | 'show' | 'restore';
  const activeRoots = new Set((await plugin.storage.getLocal<string[]>(INLINE_ROOTS_KEY)) ?? []);
  const pending = new Map<string, Promise<void>>();
  const saveRoots = () => plugin.storage.setLocal(INLINE_ROOTS_KEY, [...activeRoots]);

  async function outlineState(rem: Rem): Promise<InlineState> {
    const saved = await plugin.storage.getLocal<InlineState>(stateKey(rem._id));
    if (saved?.portalId) return saved;
    let ancestor = await plugin.rem.findOne(rem.parent ?? undefined);
    while (ancestor) {
      if (await ancestor.isDocument() || !ancestor.parent) return { portalId: ancestor._id };
      ancestor = await plugin.rem.findOne(ancestor.parent);
    }
    return { portalId: rem._id };
  }

  function registerTree(id: string) {
    return plugin.app.registerWidget(`inline_tree_${id}`, LOCATION, {
      remIdFilter: id,
      dimensions: { width: '100%', height: 'auto' },
    });
  }

  function updateView(id: string, action: ViewAction): Promise<void> {
    const update = (pending.get(id) ?? Promise.resolve()).then(async () => {
      const rem = await plugin.rem.findOne(id);
      if (!rem) return;
      const styleId = `inline-root-${id}`;
      if (action === 'show' && !activeRoots.has(id)) return;
      if (action === 'enable') {
        activeRoots.add(id);
        try {
          await registerTree(id);
          await saveRoots();
        } catch (error) {
          activeRoots.delete(id);
          await plugin.app.unregisterWidget(`inline_tree_${id}`, LOCATION);
          throw error;
        }
      } else if (action === 'show') {
        const state = await outlineState(rem);
        await rem.collapse(state.portalId);
        await plugin.app.registerCSS(styleId, hostCSS(id));
      } else {
        const state = await outlineState(rem);
        await plugin.app.registerCSS(styleId, '');
        await rem.expand(state.portalId, false);
        await plugin.app.unregisterWidget(`inline_tree_${id}`, LOCATION);
        activeRoots.delete(id);
        await saveRoots();
      }
    });
    const handled = update.catch(error => {
      console.error('Clear Tree: outline update failed', error);
      void plugin.app.toast('목차 표시를 전환하지 못했습니다. 다시 시도해 주세요.');
    });
    pending.set(id, handled);
    void handled.then(() => {
      if (pending.get(id) === handled) pending.delete(id);
    });
    return update;
  }

  plugin.event.addListener(MessagingEvents.MessageBroadcast, undefined, async event => {
    const message = event?.message ?? event;
    if (message?.type !== INLINE_VIEW_MESSAGE || typeof message.id !== 'string'
        || !/^[a-zA-Z0-9_-]+$/.test(message.id)) return;
    if (message.action === 'show' || (message.action === 'restore' && activeRoots.has(message.id))) {
      await updateView(message.id, message.action).catch(() => {});
    }
  });

  await plugin.app.registerCommand({
    id: 'jump-to-matching-section',
    name: 'Jump to Matching Section',
    keywords: 'jump heading section 본문 이동',
    description: 'Find the matching section for a heading in the original outline.',
    action: async () => jumpToMatchingSection(plugin, activeRoots),
  });

  await plugin.app.registerCommand({
    id: 'toggle-inline-tree',
    name: 'Inline Tree · 트리 전환',
    keywords: 'tree inline 트리 구조도',
    description: '이 항목의 원래 자리를 가로 트리로 전환하거나 일반 노트로 복구',
    action: async () => {
      const focused = await plugin.focus.getFocusedRem();
      const selection = await plugin.editor.getSelectedRem();
      const id = selection?.remIds?.[0] ?? focused?._id;
      if (!id) {
        await plugin.app.toast('부모 Rem 한 줄에 커서를 놓고 실행하세요.');
        return;
      }
      if (!activeRoots.has(id)) {
        const portal = await plugin.focus.getFocusedPortal();
        if (portal) await plugin.storage.setLocal(stateKey(id), { portalId: portal._id });
      }
      await updateView(id, activeRoots.has(id) ? 'restore' : 'enable').catch(() => {});
    },
  });

  for (const id of activeRoots) await registerTree(id);

  // Move existing trees to the ID-based registration before removing their legacy tag.
  await plugin.app.waitForInitialSync();
  const candidates = await plugin.search.search([LEGACY_TAG_NAME], undefined, { numResults: 20 });
  for (const candidate of candidates) {
    const tag = await plugin.rem.findOne(candidate._id);
    if (!tag || !(await tag.isPowerup())) continue;
    for (const rem of await tag.taggedRem()) {
      if (!(await rem.hasPowerup(LEGACY_POWERUP))) continue;
      if (!(await rem.getTagRems()).some(applied => applied._id === tag._id)) continue;
      // Both checks identify the retired tag even if a similarly named power-up exists.
      const label = await plugin.richText.toString(tag.text ?? []);
      if (label !== LEGACY_TAG_NAME) continue;
      if (!activeRoots.has(rem._id)) await updateView(rem._id, 'enable');
      await rem.removeTag(tag._id);
    }
  }
}

declareIndexPlugin(onActivate, async () => {});
