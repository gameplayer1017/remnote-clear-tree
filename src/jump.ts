import type { RNPlugin } from '@remnote/plugin-sdk';
import { readableText } from './rich-text';
import { matchHeading, normalizeHeading } from './navigation';
import { bodyHeadings } from './body-headings';
import { childIds } from './rem-children';

export async function jumpToMatchingSection(plugin: RNPlugin, activeRoots: Set<string>, fromTree?: {id: string; rootId: string}) {
  const notify = async (message: string) => { await plugin.app.toast(message); };
  try {
    let id = fromTree?.id;
    if (!fromTree) {
      const focused = await plugin.focus.getFocusedRem();
      const selected = await plugin.editor.getSelectedRem();
      if ((selected?.remIds?.length ?? 0) > 1) return notify('제목 한 줄만 선택하세요.');
      id = selected?.remIds?.[0] ?? focused?._id;
    }
    if (!id) return notify('원본 목록에서 제목 한 줄을 선택하세요.');
    const rem = await plugin.rem.findOne(id);
    if (!rem) return notify('제목을 찾을 수 없습니다.');
    const titleOf = async (r: typeof rem) =>
      (await readableText(r.text, value => plugin.richText.toString(value))).text;
    const title = await titleOf(rem);
    if (!normalizeHeading(title)) return notify('비어 있는 제목입니다.');
    const excluded = new Set([id]);
    let current = rem;
    let parentTitle = '';
    let preferredParentId: string | undefined;
    const seen = new Set<string>();
    while (true) {
      if (seen.has(current._id) || seen.size >= 100) return notify('문서 범위를 확인하지 못했습니다.');
      seen.add(current._id);
      if (!fromTree && activeRoots.has(current._id)) return notify('먼저 원본 목록으로 돌아가세요.');
      if (await current.isDocument() || !current.parent) break;
      const parent = await plugin.rem.findOne(current.parent);
      if (!parent) return notify('상위 문서를 찾을 수 없습니다.');
      if (current === rem) {
        parentTitle = await titleOf(parent);
        preferredParentId = parent.parent ?? undefined;
      }
      excluded.add(parent._id);
      current = parent;
    }
    if (fromTree && !seen.has(fromTree.rootId)) return notify('목차가 변경되었습니다. 다시 시도하세요.');
    // Allow traversal through ancestors, but never jump back to one.
    const source = { id, title, parentTitle, preferredParentId, hasChildren: !!(await childIds(rem)).length };
    const { records, truncated } = await bodyHeadings({
      read: async rid => {
        const r = await plugin.rem.findOne(rid);
        if (r) return { title: await titleOf(r), children: await childIds(r) };
      },
    }, current === rem ? [] : await childIds(current), new Set([id, ...activeRoots]), source, 1500, current._id);
    if (truncated) return notify('문서의 제목 검색 한도에 도달했습니다.');
    const match = matchHeading(source, records.filter(r => !excluded.has(r.id)));
    if (!match.id) return notify(match.ambiguous ? '같은 제목이 여러 개 있습니다.' : '일치하는 본문이 없습니다.');
    const target = await plugin.rem.findOne(match.id);
    if (!target) return notify('대상 본문을 찾을 수 없습니다.');
    await target.openRemAsPage();
  } catch {
    await notify('본문으로 이동하지 못했습니다. 다시 시도하세요.');
  }
}
