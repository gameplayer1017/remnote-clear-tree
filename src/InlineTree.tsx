import React from 'react';
import { TreeNode } from './model';
import './inline.css';

export function InlineTree({ root, onJump, warnings = [] }: { root: TreeNode; onJump?: (id: string) => void; warnings?: string[] }) {
  function branch(node: TreeNode, depth = 0): JSX.Element {
    return <div className={depth ? 'cti-node' : 'cti-node cti-root'} key={node.id}>
      <div className="cti-label-wrap">
        <span className="cti-label" onClick={event => {
          if (!onJump || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
              event.button !== 0 || event.detail > 1) return;
          event.preventDefault();
          event.stopPropagation();
          onJump(node.id);
        }}>{node.title || '(빈 항목)'}</span>
      </div>
      {node.children.length > 0 && <div className="cti-children">
        {node.children.map(child => branch(child, depth + 1))}
      </div>}
    </div>;
  }
  return <section className="cti" aria-label={root.title + ' 인라인 트리'}>
    {warnings.map(w => <div key={w} className="cti-warning">{w}</div>)}
    <div className="cti-scroll" tabIndex={0}>{branch(root)}</div>
  </section>;
}
