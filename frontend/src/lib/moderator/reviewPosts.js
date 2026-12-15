import { formatDateTime } from '../dateTime'

export const toReviewPost = (post) => ({
  id: post.id,
  postCode: post.code,
  slug: post.slug,
  title: post.title,
  category: post.category?.name ?? '',
  categorySlug: post.category?.slug ?? '',
  type: post.type,
  status: post.status,
  dateTime: formatDateTime(post.createdAt),
  location: [
    post.placeNameTo ? `${post.placeName} → ${post.placeNameTo}` : post.placeName,
    post.area,
  ]
    .filter(Boolean)
    .join(', '),
  locType: post.locType ?? 'point',
  placeNameTo: post.placeNameTo ?? '',
  desc: post.description ?? '',
  district: post.area ?? '',
  author: post.author?.username ?? '',
  reputation: post.author?.reputationScore ?? null,
  images: Array.isArray(post.images) ? post.images : post.coverImage ? [post.coverImage] : [],
  views: 0,
  comments: 0,
  matches: 0,
})
