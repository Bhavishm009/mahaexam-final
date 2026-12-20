import { prisma } from "@/lib/db";

export async function getAllBlogPosts({ includeDrafts = false } = {}) {
  try {
    if (prisma?.blogPost) {
      const posts = await prisma.blogPost.findMany({
        where: includeDrafts ? {} : { published: true },
        orderBy: { createdAt: "desc" },
      });
      if (posts && posts.length > 0) {
        return posts;
      }
    }
  } catch (err) {
    console.error("Error fetching blog posts via Prisma:", err?.message);
  }

  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT * FROM "BlogPost" ${includeDrafts ? "" : 'WHERE "published" = true'} ORDER BY "createdAt" DESC`,
    );
    if (rows && rows.length > 0) {
      return rows;
    }
  } catch (err) {
    console.error("Error fetching blog posts via Raw SQL:", err?.message);
  }

  return [];
}

export async function getBlogPostBySlug(slug) {
  if (!slug) return null;
  try {
    if (prisma?.blogPost) {
      const post = await prisma.blogPost.findUnique({
        where: { slug },
      });
      if (post) return post;
    }
  } catch (err) {
    console.error("Error fetching blog post by slug via Prisma:", err?.message);
  }

  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT * FROM "BlogPost" WHERE "slug" = $1 LIMIT 1`,
      slug,
    );
    if (rows && rows.length > 0) {
      return rows[0];
    }
  } catch (err) {
    console.error("Error fetching blog post by slug via Raw SQL:", err?.message);
  }

  return null;
}

export async function createBlogPost(data) {
  const slugBase = (data.title || "blog-post")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  let slug = slugBase || "blog-post";
  let count = 1;

  while (await getBlogPostBySlug(slug)) {
    slug = `${slugBase}-${count}`;
    count++;
  }

  try {
    if (prisma?.blogPost) {
      return await prisma.blogPost.create({
        data: {
          slug,
          title: data.title,
          titleMr: data.titleMr || data.title,
          content: data.content,
          contentMr: data.contentMr || data.content,
          excerpt: data.excerpt || "",
          imageUrl: data.imageUrl || null,
          category: data.category || "Exam News",
          published: data.published !== false,
          authorName: data.authorName || "MahaExam Team",
        },
      });
    }
  } catch (err) {
    console.error("Error creating blog post:", err?.message);
  }

  const id = `blog_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const title = data.title;
  const titleMr = data.titleMr || title;
  const content = data.content;
  const contentMr = data.contentMr || content;
  const excerpt = data.excerpt || "";
  const imageUrl = data.imageUrl || null;
  const category = data.category || "Exam News";
  const published = data.published !== false;
  const authorName = data.authorName || "MahaExam Team";
  const now = new Date();

  await prisma.$queryRawUnsafe(
    `INSERT INTO "BlogPost" ("id", "slug", "title", "titleMr", "content", "contentMr", "excerpt", "imageUrl", "category", "published", "authorName", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    id,
    slug,
    title,
    titleMr,
    content,
    contentMr,
    excerpt,
    imageUrl,
    category,
    published,
    authorName,
    now,
    now,
  );

  return {
    id,
    slug,
    title,
    titleMr,
    content,
    contentMr,
    excerpt,
    imageUrl,
    category,
    published,
    authorName,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateBlogPost(id, data) {
  try {
    if (prisma?.blogPost) {
      return await prisma.blogPost.update({
        where: { id },
        data: {
          title: data.title,
          titleMr: data.titleMr,
          content: data.content,
          contentMr: data.contentMr,
          excerpt: data.excerpt,
          imageUrl: data.imageUrl,
          category: data.category,
          published: data.published,
          authorName: data.authorName,
        },
      });
    }
  } catch (err) {
    console.error("Error updating blog post:", err?.message);
  }

  const now = new Date();
  await prisma.$queryRawUnsafe(
    `UPDATE "BlogPost"
     SET "title" = $1, "titleMr" = $2, "content" = $3, "contentMr" = $4, "excerpt" = $5, "imageUrl" = $6, "category" = $7, "published" = $8, "authorName" = $9, "updatedAt" = $10
     WHERE "id" = $11`,
    data.title,
    data.titleMr,
    data.content,
    data.contentMr,
    data.excerpt,
    data.imageUrl,
    data.category,
    data.published,
    data.authorName,
    now,
    id,
  );

  return (await getBlogPostBySlug(data.slug)) || { id, ...data };
}

export async function getBlogPostById(id) {
  if (!id) return null;
  try {
    if (prisma?.blogPost) {
      const post = await prisma.blogPost.findUnique({
        where: { id },
      });
      if (post) return post;
    }
  } catch (err) {
    console.error("Error fetching blog post by id via Prisma:", err?.message);
  }

  try {
    const rows = await prisma.$queryRawUnsafe(
      `SELECT * FROM "BlogPost" WHERE "id" = $1 LIMIT 1`,
      id,
    );
    if (rows && rows.length > 0) return rows[0];
  } catch (err) {
    console.error("Error fetching blog post by id via Raw SQL:", err?.message);
  }

  return FALLBACK_BLOGS.find((b) => b.id === id) || null;
}

export async function deleteBlogPost(id) {
  try {
    if (prisma?.blogPost) {
      return await prisma.blogPost.delete({
        where: { id },
      });
    }
  } catch (err) {
    console.error("Error deleting blog post:", err?.message);
  }

  await prisma.$queryRawUnsafe(`DELETE FROM "BlogPost" WHERE "id" = $1`, id);
  return { id };
}

export async function deleteBlogPosts(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return { count: 0 };
  try {
    if (prisma?.blogPost) {
      return await prisma.blogPost.deleteMany({
        where: { id: { in: ids } },
      });
    }
  } catch (err) {
    console.error("Error in deleteBlogPosts:", err?.message);
  }

  await prisma.$queryRawUnsafe(`DELETE FROM "BlogPost" WHERE "id" = ANY($1::text[])`, ids);
  return { count: ids.length };
}
