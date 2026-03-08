import { NextRequest, NextResponse } from 'next/server';
import { getPost, updatePost } from '@/connectors/wordpress/client';

// GET /api/wordpress/posts/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const post = await getPost(parseInt(id));
    return NextResponse.json(post);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Post not found',
      },
      { status: 404 }
    );
  }
}

// PUT /api/wordpress/posts/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json() as Parameters<typeof updatePost>[1];
    const post = await updatePost(parseInt(id), body);
    return NextResponse.json(post);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to update WordPress post',
      },
      { status: 500 }
    );
  }
}
