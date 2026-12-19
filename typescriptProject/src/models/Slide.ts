export type SlideType = 'title' | 'content';

export type SlideLayout = 'text-only' | 'image-only' | 'text-and-image';

export interface Slide {
  id: string;
  type: SlideType;
  layout?: SlideLayout;
  title: string;
  content?: string;
  imageUrl?: string;
  author?: string;
  topic?: string;
  slideNumber?: number;
  date?: string;
}
