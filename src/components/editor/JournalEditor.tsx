"use client";

import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect } from "react";

export function JournalEditor({
  content,
  onChange,
}: {
  content: string;
  onChange: (html: string) => void;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: true }),
      Placeholder.configure({ placeholder: "Write today's trade review..." }),
    ],
    content,
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getHTML()),
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  const toolbarButton = (
    label: string,
    active: boolean,
    action: () => void,
  ) => (
    <button
      type="button"
      aria-label={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={action}
      className={`h-8 min-w-8 rounded-md px-2 text-sm ${
        active ? "bg-accent text-accent-foreground" : "hover:bg-muted"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-background">
      <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
        {toolbarButton("B", editor?.isActive("bold") ?? false, () =>
          editor?.chain().focus().toggleBold().run(),
        )}
        {toolbarButton("I", editor?.isActive("italic") ?? false, () =>
          editor?.chain().focus().toggleItalic().run(),
        )}
        {toolbarButton("S", editor?.isActive("strike") ?? false, () =>
          editor?.chain().focus().toggleStrike().run(),
        )}
        {toolbarButton("H2", editor?.isActive("heading", { level: 2 }) ?? false, () =>
          editor?.chain().focus().toggleHeading({ level: 2 }).run(),
        )}
        {toolbarButton("List", editor?.isActive("bulletList") ?? false, () =>
          editor?.chain().focus().toggleBulletList().run(),
        )}
        {toolbarButton("Quote", editor?.isActive("blockquote") ?? false, () =>
          editor?.chain().focus().toggleBlockquote().run(),
        )}
        {toolbarButton("Undo", false, () => editor?.chain().focus().undo().run())}
        {toolbarButton("Redo", false, () => editor?.chain().focus().redo().run())}
      </div>
      <EditorContent
        editor={editor}
        className="min-h-72 [&_.tiptap]:min-h-72 [&_.tiptap]:p-4 [&_.tiptap]:focus:outline-none [&_.tiptap_h2]:text-xl [&_.tiptap_h2]:font-semibold [&_.tiptap_ul]:list-disc [&_.tiptap_ul]:pl-6 [&_.tiptap_blockquote]:border-l-2 [&_.tiptap_blockquote]:border-accent [&_.tiptap_blockquote]:pl-4 [&_.tiptap_blockquote]:text-muted-foreground"
      />
    </div>
  );
}
