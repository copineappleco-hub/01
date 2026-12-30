/* MobileComposer, modified from assistant-ui/assistant-ui @89174d1. See THIRD-PARTY.txt. */

import {useRef,useLayoutEffect,type ComponentProps} from "react";
import { ArrowUpIcon, LibraryBig, SquareIcon } from "lucide-react";
const cn = (...tokens) => tokens.filter(Boolean).join(" ");
const field="field", ghostButton="more", inkButton="ink";

export function MobileComposer({
  value,
  keyboardOpen,
  running,
  actions,
  onAction,
  onAttach,
  onValueChange,
  onSend,
  onStop,
  onFocus,
  className,
  ...props
}: Omit<
  ComponentProps<"div">,
  | "children"
  | "value"
  | "keyboardOpen"
  | "running"
  | "actions"
  | "onAction"
  | "onAttach"
  | "onValueChange"
  | "onSend"
  | "onStop"
  | "onFocus"
> & {
  value: string;
  keyboardOpen: boolean;
  running: boolean;
  actions: readonly string[];
  onAction?: (action: string) => void;
  onAttach?: () => void;
  onValueChange?: (value: string) => void;
  onSend?: () => void;
  onStop?: () => void;
  onFocus?: () => void;
}) {
  const node=useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(()=>{
    const resize=()=>{ const el=node.current; if(!el)return; el.style.height='auto';el.style.height=Math.min(120,el.scrollHeight)+'px' }
    resize()
    document.fonts?.ready.then(resize)
    document.fonts?.addEventListener("loadingdone",resize)
    window.addEventListener('resize',resize)
    return ()=>{window.removeEventListener('resize',resize);document.fonts?.removeEventListener("loadingdone",resize)}
  },[value])
  const isBlank = value.trim() === "";

  return (
    <div
      data-slot="mobile-composer"
      className={cn(
        "composer",
        keyboardOpen ? "focused" : "",
        className,
      )}

      {...props}
    >
      {!keyboardOpen && actions.length>0 && (
        <div className="suggestions">
          {actions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => onAction?.(action)}
              disabled={!onAction}
              className={cn(
                "disabled:pointer-events-none",
                field,
                "suggestion",
              )}
            >
              {action}
            </button>
          ))}
        </div>
      )}

      <div className="inputLine">
        {onAttach && <button
          type="button"
          aria-label="助手找到的参考作品"
          onClick={onAttach}
          disabled={!onAttach}
          className={cn(
            ghostButton,
            field,
            "add",
          )}
        >
          <LibraryBig size={21} />
        </button>}

        <div
          className={cn(
            field,
            "textWrap",
          )}
        >
          <textarea rows={1} maxLength={350} enterKeyHint="send" ref={node}
            value={value}
            onChange={(event) => onValueChange?.(event.target.value)}
            onFocus={onFocus}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey) return;
              if (
                event.nativeEvent.isComposing ||
                event.nativeEvent.keyCode === 229
              )
                return;
              event.preventDefault();
              if (!running && !isBlank && onSend) onSend();
            }}
            placeholder="补充要求或问问原因"
            aria-label="给助手发消息"
            className="typing"
          />
          
        </div>

        {(onSend || onStop) && (
          <button
            type="button"
            aria-label={running ? "停止" : "发送"}
            onClick={running ? onStop : onSend}
            disabled={running ? !onStop : !onSend || isBlank}
            className={cn(
              inkButton,
              "send",
            )}
          >
            {running ? (
              <SquareIcon size={14} fill="currentColor" />
            ) : (
              <ArrowUpIcon size={21} strokeWidth={2.35} />
            )}
          </button>
        )}
      </div>

    </div>
  );
}
