import { ArrowLeftOutlined, DeleteOutlined, ExportOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Col, Flex, Input, Popconfirm, Result, Row, Tabs, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { Link, useBlocker, useNavigate, useParams } from "react-router";
import { MarkdownEditor } from "@/components/posts/markdown-editor";
import { PostGuide, TEMPLATE } from "@/components/posts/post-guide";
import { PostPreview } from "@/components/posts/post-preview";
import { PostSide } from "@/components/posts/post-side";
import { SettingsSkeleton } from "@/components/skeletons";
import { usePosts } from "@/hooks/use-posts";
import { uploadError } from "@/lib/image";
import { LIMITS, MIN_WORDS, newPost, readMinutes, SITE_URL, slugify, wordCount, type Post } from "@/lib/posts/types";
import { useTitle } from "@/lib/use-title";

// Viết / sửa bài Cẩm nang (docs/pages/blog.md): /posts/new (bài mới) hoặc /posts/:id. Trái: tiêu đề, đoạn mở đầu, nội dung (Soạn / Xem trước);
// phải: cài đặt + Google. Nháp: Lưu nháp / Đăng lên web. Đã đăng: Lưu (cập nhật web ngay) / Gỡ khỏi web. Rời trang khi chưa lưu thì hỏi lại
const editable = (p: Post) => JSON.stringify([p.title, p.slug, p.excerpt ?? "", p.cover ?? "", p.topic, p.content, p.productIds, p.pinned, p.seoTitle ?? "", p.seoDescription ?? ""]);

export function PostPage() {
  const { id = "new" } = useParams();
  const posts = usePosts();
  const saved = id === "new" ? undefined : posts.byId.get(id);
  if (posts.loading) return <SettingsSkeleton />;
  if (id !== "new" && !saved)
    return (
      <Result
        status="404"
        title="Không tìm thấy bài viết"
        subTitle="Bài này đã bị xóa hoặc đường dẫn không đúng."
        extra={
          <Link to="/posts">
            <Button type="primary">Về danh sách bài</Button>
          </Link>
        }
      />
    );
  return <PostEditor key={id} saved={saved} posts={posts} />;
}

function PostEditor({ saved, posts }: { saved?: Post; posts: ReturnType<typeof usePosts> }) {
  const { message, modal } = App.useApp();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post>(() => saved ?? newPost());
  const [busy, setBusy] = useState(false);
  // So phần sửa được (bản BE trả về khác giờ cập nhật — không tính là thay đổi)
  const dirty = saved ? editable(post) !== editable(saved) : !!(post.title || post.content || post.excerpt);
  useTitle(post.title ? `Bài: ${post.title}` : "Bài mới");
  const change = (p: Partial<Post>) => setPost((x) => ({ ...x, ...p }));

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !busy && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    // Mỗi lần vẽ lại blocker là đối tượng mới → đóng hộp cũ khi mở lại, luôn chỉ một hộp hỏi
    const ask = modal.confirm({
      title: "Bỏ các thay đổi chưa lưu?",
      okText: "Bỏ thay đổi",
      okButtonProps: { danger: true },
      cancelText: "Tiếp tục sửa",
      onOk: () => blocker.proceed(),
      onCancel: () => blocker.reset(),
    });
    return () => ask.destroy();
  }, [blocker, modal]);

  const slug = slugify(post.slug || post.title);
  const clash = posts.posts.find((x) => x.id !== post.id && x.slug === slug);
  const slugError = clash ? `Bài “${clash.title}” đã dùng đường dẫn này.` : undefined;
  const words = wordCount(post.content);

  // published: trạng thái sau khi lưu (đăng / gỡ / giữ nguyên)
  const save = async (published: boolean, done: string) => {
    if (!post.title.trim()) return message.error("Nhập tiêu đề bài.");
    if (!slug) return message.error("Đường dẫn chỉ gồm chữ không dấu, số và dấu gạch nối.");
    if (slugError) return message.error(slugError);
    if (published && !post.content.trim()) return message.error("Bài cần có nội dung trước khi đăng.");
    setBusy(true);
    try {
      const next = await posts.save({ ...post, title: post.title.trim(), slug, published });
      setPost(next);
      message.success(done);
      if (!saved) navigate(`/posts/${next.id}`, { replace: true });
    } catch (e) {
      message.error(`Chưa lưu được: ${uploadError(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await posts.remove(post.id);
      message.success("Đã xóa bài viết.");
      navigate("/posts");
    } catch (e) {
      message.error(`Chưa xóa được: ${uploadError(e)}`);
      setBusy(false);
    }
  };

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center" wrap gap={12}>
        <Flex align="center" gap={8} style={{ minWidth: 0 }}>
          <Link to="/posts" aria-label="Về danh sách bài">
            <Button type="text" icon={<ArrowLeftOutlined />} />
          </Link>
          <Typography.Title level={3} style={{ margin: 0 }} ellipsis>
            {post.title || "Bài mới"}
          </Typography.Title>
          {saved && <Tag color={saved.published ? "success" : "default"}>{saved.published ? "Đã đăng" : "Nháp"}</Tag>}
          {dirty && <Tag color="warning">Có thay đổi chưa lưu</Tag>}
        </Flex>
        <Flex gap={8} wrap>
          {saved?.published && (
            <a href={`${SITE_URL}/cam-nang/${saved.slug}`} target="_blank" rel="noopener noreferrer">
              <Button icon={<ExportOutlined />}>Xem trên web</Button>
            </a>
          )}
          {saved && (
            <Popconfirm title="Xóa bài viết này?" description="Xóa rồi không khôi phục được." okText="Xóa" okButtonProps={{ danger: true }} cancelText="Hủy" onConfirm={remove}>
              <Button danger icon={<DeleteOutlined />} disabled={busy}>
                Xóa
              </Button>
            </Popconfirm>
          )}
          {saved?.published ? (
            <>
              <Popconfirm
                title="Gỡ bài khỏi web?"
                description="Bài thành nháp, khách không xem được nữa."
                okText="Gỡ"
                cancelText="Hủy"
                onConfirm={() => save(false, "Đã gỡ bài khỏi web — bài thành nháp.")}
              >
                <Button disabled={busy}>Gỡ khỏi web</Button>
              </Popconfirm>
              <div className="mobile-dock">
                <Button type="primary" loading={busy} onClick={() => save(true, "Đã lưu — web cập nhật bài.")}>
                  Lưu
                </Button>
              </div>
            </>
          ) : (
            <div className="mobile-dock">
              <Button loading={busy} onClick={() => save(false, "Đã lưu nháp.")}>
                Lưu nháp
              </Button>
              <Button type="primary" loading={busy} onClick={() => save(true, "Đã đăng bài lên web.")}>
                Đăng lên web
              </Button>
            </div>
          )}
        </Flex>
      </Flex>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card size="small">
            <Flex vertical gap={12}>
              <PostGuide empty={!post.content.trim()} onTemplate={() => change({ content: TEMPLATE })} />
              <label className="post-field">
                <span className="post-label">
                  Tiêu đề bài <span className="post-required">*</span>
                </span>
                <Input
                  value={post.title}
                  onChange={(e) => change({ title: e.target.value })}
                  placeholder="vd: Đốt nến lần đầu thế nào để không bị lõm?"
                  maxLength={LIMITS.title}
                  showCount
                  size="large"
                  className="post-title-input"
                  aria-label="Tiêu đề bài"
                />
              </label>
              <label className="post-field">
                <span className="post-label">
                  Đoạn mở đầu <span className="post-hint">— 1–2 câu tóm ý bài, hiện dưới tiêu đề và ở thẻ bài</span>
                </span>
                <Input.TextArea
                  value={post.excerpt}
                  onChange={(e) => change({ excerpt: e.target.value })}
                  placeholder="vd: Lần đốt đầu tiên quyết định hũ nến cháy đều hay bị lõm. Ba điều nhỏ giúp nến cháy đẹp tới tận đáy hũ."
                  maxLength={LIMITS.excerpt}
                  showCount
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  aria-label="Đoạn mở đầu"
                />
              </label>
              <span className="post-label" style={{ marginBottom: -8 }}>
                Nội dung bài <span className="post-required">*</span>
              </span>
              <Tabs
                items={[
                  { key: "edit", label: "Soạn", children: <MarkdownEditor value={post.content} onChange={(content) => change({ content })} title={post.title} /> },
                  { key: "preview", label: "Xem trước", children: <PostPreview title={post.title} excerpt={post.excerpt} content={post.content} /> },
                ]}
              />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                ~{words.toLocaleString("vi-VN")} chữ · {readMinutes(post.content)} phút đọc
              </Typography.Text>
              {(words < MIN_WORDS || !post.cover) && post.content.trim() && (
                <Alert
                  type="info"
                  showIcon
                  message={[words < MIN_WORDS && `Bài khá ngắn — nên từ ${MIN_WORDS} chữ để Google đánh giá cao hơn.`, !post.cover && "Chưa có ảnh bìa — thẻ bài và link chia sẻ sẽ thiếu ảnh."]
                    .filter(Boolean)
                    .join(" ")}
                />
              )}
            </Flex>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <PostSide post={post} change={change} slugError={slugError} />
        </Col>
      </Row>
    </Flex>
  );
}
