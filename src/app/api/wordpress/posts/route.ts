import { NextRequest, NextResponse } from 'next/server';
import { fetchPosts, createPost } from '@/connectors/wordpress/client';
import '@/connectors/wordpress/index'; // trigger self-registration

// GET /api/wordpress/posts?page=1&perPage=100&postType=posts
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') ?? '1');
  const perPage = parseInt(searchParams.get('perPage') ?? '100');
  const postType = searchParams.get('postType') ?? 'posts';

  try {
    const posts = await fetchPosts(page, perPage, postType);
    return NextResponse.json(posts);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'WordPress connection failed — check WP_APP_PASSWORD in .env.local',
      },
      { status: 500 }
    );
  }
}

// POST /api/wordpress/posts
// Always creates as draft — never publishes directly
export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const post = await createPost({
      ...body,
      status: 'draft', // enforce draft — never publish directly from the API
    } as Parameters<typeof createPost>[0]);
    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to create WordPress post',
      },
      { status: 500 }
    );
  }
}
