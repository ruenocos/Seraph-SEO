export interface WpPost {
  id: number;
  slug: string;
  status: string;
  type: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
  meta: {
    _yoast_wpseo_focuskw?: string;
    _yoast_wpseo_title?: string;
    _yoast_wpseo_metadesc?: string;
    _yoast_wpseo_canonical?: string;
    '_yoast_wpseo_meta-robots-noindex'?: string;
  };
}

export interface WpPostType {
  slug: string;
  rest_base: string;
  name: string;
}

export interface CreatePostInput {
  title: string;
  content: string;
  status: 'draft' | 'publish';
  meta: {
    _yoast_wpseo_focuskw?: string;
    _yoast_wpseo_title?: string;
    _yoast_wpseo_metadesc?: string;
    _yoast_wpseo_canonical?: string;
    '_yoast_wpseo_meta-robots-noindex'?: string;
  };
}

function getEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name} — add it to .env.local`);
  }
  return value;
}

export function getAuthHeader(): { Authorization: string } {
  const username = getEnvVar('WP_USERNAME');
  const password = getEnvVar('WP_APP_PASSWORD');
  const encoded = Buffer.from(`${username}:${password}`).toString('base64');
  return { Authorization: `Basic ${encoded}` };
}

function getBaseUrl(): string {
  return getEnvVar('WP_BASE_URL').replace(/\/$/, '');
}

async function wpFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${getBaseUrl()}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(
      `WordPress API error ${response.status} ${response.statusText} for ${path} — check WP_BASE_URL and WP_APP_PASSWORD in .env.local`
    );
  }

  return response.json() as Promise<T>;
}

export async function fetchPosts(
  page = 1,
  perPage = 100,
  postType = 'posts'
): Promise<WpPost[]> {
  return wpFetch<WpPost[]>(
    `/wp-json/wp/v2/${postType}?per_page=${perPage}&page=${page}&status=publish`
  );
}

export async function getPost(id: number, postType = 'posts'): Promise<WpPost> {
  return wpFetch<WpPost>(`/wp-json/wp/v2/${postType}/${id}`);
}

export async function createPost(
  input: CreatePostInput,
  postType = 'posts'
): Promise<WpPost> {
  return wpFetch<WpPost>(`/wp-json/wp/v2/${postType}`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updatePost(
  id: number,
  input: Partial<CreatePostInput>,
  postType = 'posts'
): Promise<WpPost> {
  return wpFetch<WpPost>(`/wp-json/wp/v2/${postType}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function fetchAllPostTypes(): Promise<WpPostType[]> {
  const typesMap = await wpFetch<Record<string, WpPostType>>('/wp-json/wp/v2/types');
  return Object.values(typesMap);
}

export async function fetchAllPublishedPosts(): Promise<WpPost[]> {
  const postTypes = await fetchAllPostTypes();
  const allPosts: WpPost[] = [];

  for (const postType of postTypes) {
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      try {
        const posts = await fetchPosts(page, 100, postType.rest_base);
        allPosts.push(...posts);
        hasMore = posts.length === 100;
        page++;
      } catch {
        // Some post types may not support listing — skip them
        hasMore = false;
      }
    }
  }

  return allPosts;
}

export async function testConnection(): Promise<boolean> {
  try {
    await wpFetch<unknown>('/wp-json/wp/v2/users/me');
    return true;
  } catch {
    return false;
  }
}
