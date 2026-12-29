---
title: 'Web Scraping Project: Crawling the Maoyan Top 100 Chart'
publishDate: '2024-09-07T00:55:01'
updatedDate: '2024-09-07T00:55:01'
description: 'A Python tutorial on scraping the Maoyan Top 100 movie chart with requests, regex parsing, JSON storage, image downloads, and a process pool.'
tags:
  - 'web-scraping'
  - 'maoyan'
  - 'python'
  - 'notes'
draft: false
language: 'English'
link: 'crawl-maoyan'
aiSummary: 'This tutorial scrapes the Maoyan Top 100 movie chart in four steps: fetching a single page with requests, extracting rank, title, cast, release date, score, and poster URL with a regular expression, saving results as JSON lines while downloading poster images, and finally parallelizing across all ten pages with a multiprocessing pool. The complete runnable script is included at the end.'
---

# Crawling the Maoyan Top 100 Chart

## 1. The Scraping Workflow

There are four main steps:

1. Fetch a single page: use requests to request the target site, get the HTML of one page, and return the result.
2. Parse with a regular expression: analyze the HTML to extract each movie's title, starring actors, release date, score, image link, and so on.
3. Save to files: store the results as files — one JSON string per line for each movie, with images saved in jpg format.
4. Loop with multiple processes: iterate over all pages and use multiple processes to speed up the crawl.

<!--more-->

## 2. Step-by-Step Analysis

### 1. Fetching a Single Page

Notice that the page number is controlled by the `offset` variable: 100 entries across 10 pages, 10 entries per page, so offset runs from 0 to 9. Use offset as a variable — first scrape a single page, then loop over every page.

```py
base_url = 'https://maoyan.com'
url = 'https://maoyan.com/board/4?offset=' + str(offset)
html = get_one_page(url)

def get_one_page(url):
    try:
        response = requests.get(url)
        if response.status_code == 200:
            return response.text
        else:
            return None
    except RequestException:
        return None
```

Fetching is done with the `get` method from requests — the standard routine. Normally it returns status code 200; otherwise it returns None.

### 2. Parsing with a Regular Expression

```py
def parse_one_page(base_url, html):
    pattern = re.compile('<dd>.*?<i.*?board-index.*?">(\d+)</i>.*?href="(.*?)".*?data-src="(.*?)".*?data-val=.*?>(.*?)</a>.*?star">(.*?)</p>'
                         '.*?releasetime">(.*?)</p>.*?score.*?integer">(.*?)</i>.*?fraction">(.*?)</i>.*?</dd>', re.S)
    items = re.findall(pattern, html)

    for item in items:
        yield {
            'index': item[0],
            'url': base_url + item[1],
            'image': item[2],
            'title': item[3],
            'actor': item[4].strip()[3:],
            'time': item[5].strip()[5:],
            'score': item[6] + item[7]
        }

```

This part is mainly about writing the regular expression. For anyone learning web scraping, regex is a fundamental skill — basic yet important; if you don't know it, go Google it. There are plenty of ways to parse a web page, such as BeautifulSoup and PyQuery, which you can pick up with some front-end knowledge — but if someone asks whether you know regex after learning scraping, would you really be comfortable saying no? Once the pattern is written, use the `findall` method to extract every matching string into `items`, which is a list. Finally, a `yield` generator produces and returns a dictionary for each entry.

### 3. Saving to Files

```py
def write_to_file(content):
    with open('result.txt','a', encoding='utf-8') as f:

        # When printed below it shows Chinese characters; if the written file has encoding issues, the JSON conversion will break
        f.write(json.dumps(content, ensure_ascii=False) + '\n')  # Convert each dictionary to JSON per line, append '\n', then write to the file

def download_image(url):
    print('Downloading', url)
    try:
        response = requests.get(url)
        if response.status_code == 200:
            save_image(response.content)
        return None
    except ConnectionError:
        return None

def save_image(content):
    file_path = '{0}/{1}.{2}'.format(os.getcwd() + r'/images/', md5(content).hexdigest(), 'jpg')
    print(file_path)
    if not os.path.exists(file_path):
        with open(file_path, 'wb') as f:
            f.write(content)
            f.close()

```

This part is actually very simple and formulaic, but watch out for file encoding: Chinese text needs 'utf-8'. Of course there are other encodings too — you can find them in the source code.

### 4. Looping with Multiple Processes

```py
pool = Pool()
pool.map(main, [i*10 for i in range(10)])
```

Just create a process pool, call its `map` method with the loop count, and you're done.

```py
import requests
from requests.exceptions import RequestException
import re
import json
from multiprocessing import Pool  # Use a process pool for multi-process scraping
import os
from hashlib import md5


def get_one_page(url):
    try:
        response = requests.get(url)
        if response.status_code == 200:
            return response.text
        else:
            return None
    except RequestException:
        return None

def parse_one_page(base_url, html):
    pattern = re.compile('<dd>.*?<i.*?board-index.*?">(\d+)</i>.*?href="(.*?)".*?data-src="(.*?)".*?data-val=.*?>(.*?)</a>.*?star">(.*?)</p>'
                         '.*?releasetime">(.*?)</p>.*?score.*?integer">(.*?)</i>.*?fraction">(.*?)</i>.*?</dd>', re.S)
    items = re.findall(pattern, html)

    for item in items:
        yield {
            'index': item[0],
            'url': base_url + item[1],
            'image': item[2],
            'title': item[3],
            'actor': item[4].strip()[3:],
            'time': item[5].strip()[5:],
            'score': item[6] + item[7]
        }

def write_to_file(content):
    with open('result.txt','a', encoding='utf-8') as f:

        # When printed below it shows Chinese characters; if the written file has encoding issues, the JSON conversion will break
        f.write(json.dumps(content, ensure_ascii=False) + '\n')  # Convert each dictionary to JSON per line, append '\n', then write to the file

def download_image(url):
    print('Downloading', url)
    try:
        response = requests.get(url)
        if response.status_code == 200:
            save_image(response.content)
        return None
    except ConnectionError:
        return None


def save_image(content):
    file_path = '{0}/{1}.{2}'.format(os.getcwd() + r'/images/', md5(content).hexdigest(), 'jpg')
    print(file_path)
    if not os.path.exists(file_path):
        with open(file_path, 'wb') as f:
            f.write(content)
            f.close()


def main(offset):
    base_url = 'https://maoyan.com'
    url = 'https://maoyan.com/board/4?offset=' + str(offset)
    html = get_one_page(url)
    # print(html)
    for item in parse_one_page(base_url, html):
        print(item)
        write_to_file(item)
        download_image(item['image'])


if __name__ == '__main__':
    # for i in range(10):
    #     main(i*10)

    # First create a process pool, then use the map method to let processes enter the pool
    pool = Pool()
    pool.map(main, [i*10 for i in range(10)])
```
