import ReactMarkdown from 'react-markdown';

export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-3 leading-6 [&_a]:text-accent [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-4 [&_h1]:text-lg [&_h1]:font-normal [&_h2]:text-sm [&_h2]:font-normal [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-auto [&_pre]:bg-soft [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5 [&_:is(h2,h3,h4)]:mt-4 [&_:is(h2,h3,h4)]:font-normal">
      <ReactMarkdown components={{ h1: ({ children }) => <h2>{children}</h2> }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
