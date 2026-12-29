---
title: 'Free Image Hosting with Cloudflare R2 + PicGo: Double Your Blogging Speed'
publishDate: '2026-07-06T07:50:00'
description: 'Build a free image host on Cloudflare R2 and pair it with PicGo for screenshot-to-upload, paste-to-embed blogging — no more manual image management.'
tags:
  - 'cloudflare'
  - 'r2'
  - 'picgo'
  - 'image-hosting'
  - 'tools'
comment: true
draft: false
language: 'English'
link: 'cloudflare-r2-picgo-image-hosting'
aiSummary: 'This guide walks through building a free image host on Cloudflare R2 — bucket setup, public access via a custom domain, and API tokens — and wiring it into PicGo through the S3 plugin. The result is a screenshot-to-paste workflow with 10GB of free storage, zero egress fees, and long-lived caching plus hotlink protection on top.'
---

## The Pain: Managing Images While Blogging

Technical blogging inevitably means screenshots and architecture diagrams. My old workflow looked like this:

1. Take a screenshot → save it locally
2. Put the image into the project's `public/img/` directory
3. Write a relative path in Markdown
4. Commit it to the Git repository

Over time, the Git repository kept ballooning, and cloning it took forever. Worse, images were coupled to the posts, so republishing elsewhere meant reprocessing every image. A reliable image host is a must-have.

## Why Cloudflare R2 + PicGo

| Option | Storage cost | Traffic cost | Speed | Reliability |
| ----------------- | ------------- | -------- | ------ | ----------------- |
| Weibo image host | Free | Free | Fast | ❌ May disappear at any time |
| GitHub + jsDelivr | Free | Free | Average | ❌ Repository size limits |
| Alibaba Cloud OSS | Paid | Paid | Fast | ✅ |
| **Cloudflare R2** | **10GB free** | **Free** | **Fast** | **✅** |

R2's core advantage is **zero egress fees**. With object storage, traffic usually costs far more than storage itself, and R2 simply waives that expense. The free tier includes 10GB of storage per month, 1 million Class A operations (writes, listings, etc.) and 10 million Class B operations (reads), with no egress charges at all — very friendly for a blog image host.

PicGo is an open-source image-hosting client. The latest release, **v2.5.3** (June 2026), supports automatic screenshot uploads, clipboard image uploads, and copying the link to your clipboard automatically. Paired with R2, it truly delivers a one-step "screenshot → paste" workflow.

## Step 1: Enable Cloudflare R2

### 1. Sign up and add a payment method

Go to the [Cloudflare dashboard](https://dash.cloudflare.com) and find "R2 Object Storage" under Storage & Databases in the left menu. First-time use requires adding a credit card or PayPal — **this is only for identity verification and will not charge you automatically**.

### 2. Create a bucket

Click "Create bucket":

- **Name**: your choice, e.g. `blog-images` (globally unique)
- **Location**: pick "Asia-Pacific (APAC)" for users in China, or "Western North America (WNAM)" to balance domestic and international access
- **Storage class**: Standard

### 3. Configure public access (critical)

A newly created bucket is private by default, so you need to enable public access manually.

**Option 1: r2.dev subdomain (testing only)**

Settings → R2.dev subdomain → Allow access, and type `allow`.

You will get a public address like `https://pub-xxxxx.r2.dev`, but it is rate-limited and not suitable for production.

**Option 2: Custom domain (recommended)**

If you already have a domain managed on Cloudflare, binding a custom domain (e.g. img.yourdomain.com) is strongly recommended.
Steps: open the bucket's Settings → Custom Domains → click Connect Domain, enter your subdomain (e.g. img.yourdomain.com), and Cloudflare will generate the corresponding DNS record automatically. Once the configuration is done and DNS has propagated, images in the bucket are directly accessible through that domain.

Every image URL then looks like `https://img.yourdomain.com/xxx.png`.

### 4. Create an API token

R2 overview page → "Manage R2 API Tokens" in the top-right → Create API token:

- Choose the "**Object Read & Write**" permission
- Immediately save the three key pieces of information after creation (shown only once):
  - **Access Key ID**
  - **Secret Access Key**
  - **S3 API endpoint**: in the format `https://xxxxx.r2.cloudflarestorage.com`

## Step 2: Install and Configure PicGo

### 1. Install PicGo

Download the latest release (currently v2.5.3) from [GitHub Releases](https://github.com/Molunerfinn/PicGo/releases) or the [official website](https://molunerfinn.com/PicGo/). macOS, Windows, and Linux are all supported.

> Advanced users may consider [PicList](https://github.com/Kuingsmile/PicList), which builds on PicGo with image management, batch compression, watermarks, and more.

### 2. Install the S3 plugin

R2 is compatible with the AWS S3 API, and PicGo connects to it through an S3 plugin.

Open PicGo → Plugin settings → search for `s3` → install **picgo-plugin-s3**.

### 3. Configure the S3 image host

Go to "Image host settings" → "Amazon S3" and fill in the following parameters:

| Parameter | Value | Notes |
| ----------- | -------------------------------------- | ------------------------- |
| Access Key ID | Your R2 Access Key ID | The short string; don't confuse it with the secret |
| Secret Access Key | Your R2 Secret Access Key | The long string |
| Bucket | `blog-images` | The name of the bucket you created |
| File path | `{year}/{month}/{md5}.{extName}` | Organized by year/month; MD5 prevents name collisions |
| Custom endpoint | `https://xxx.r2.cloudflarestorage.com` | The S3 API endpoint, including https:// |
| Custom domain | `https://img.yourdomain.com` | The public access domain, including https:// |
| Region | `auto` | R2 ignores this parameter |
| Upload style | **Path-style** | This option is mandatory |

> ⚠️ Do **not** start the file path with `/`. Correct: `{year}/{month}/{md5}.{extName}`. Wrong: `/{year}/{month}/{md5}.{extName}`

Save the settings, set it as the default image host, drag a test image into the upload area, and open the returned link in your browser to verify it works.

## Step 3: Using the Image Host in Your Writing Workflow

Once configured, the blogging workflow shrinks to:

```plain
Screenshot → auto-upload → paste link → keep writing
```

In practice:

1. **Take a screenshot with a shortcut** (macOS: `Cmd+Shift+4` / Windows: `Win+Shift+S`); PicGo automatically detects the clipboard image and uploads it
2. After a successful upload, the link is copied to your clipboard automatically
3. Back in your editor, just press `Cmd+V` to paste Markdown image syntax

PicGo supports custom link formats. Under "PicGo settings" → "Custom link format", set it to:

```plain
![{$fileName}]({$url})
```

What you paste is then ready-made Markdown image syntax — no need to add `![]()` by hand.

## Advanced Optimizations

### 1. Caching rules (fewer requests)

Cloudflare dashboard → your domain → Rules → Cache Rules:

- Match `img.yourdomain.com/*`
- Edge cache TTL: 6 months
- Browser cache TTL: 1 month

Images basically never change, so long-lived caching drastically cuts R2 read requests.

### 2. Hotlink protection

Cloudflare → WAF → create a rule that blocks requests whose Referer is not your own domain:

```plain
(http.referer ne "https://jimdeng.com") and (http.referer ne "")
```

### 3. Common problems

**403 upload failure** → Check whether the Access Key ID and Secret Key are swapped, and whether the token has read/write permission.

**Upload succeeds but the image won't load** → Check that public access or the custom domain is configured correctly, and that the URL includes `https://`.

**Plugin installation fails** → Make sure Node.js is installed, or try a different network / running as administrator.

## Summary

Thirty minutes of setup, and you never manage image files by hand again:

1. Cloudflare R2 for storage — 10GB free, zero egress fees
2. PicGo as the upload client — screenshot to upload, paste to embed
3. Custom domain + long-lived caching — fast and reliable access

A slimmer Git repository and a simpler writing workflow: two wins at once.
