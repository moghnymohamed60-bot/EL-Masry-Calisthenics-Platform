import { isDirectVideo } from "../../../../shared/media";

export function VideoPlayer({ url, title }: { url: string; title: string }) {
  return (
    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border-2 border-brand-blue/50">
      {isDirectVideo(url) ? (
        <video key={url} src={url} controls playsInline preload="metadata" className="w-full h-full object-contain" />
      ) : (
        <iframe
          key={url}
          src={url}
          title={title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
    </div>
  );
}
