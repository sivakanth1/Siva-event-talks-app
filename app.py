import os
from flask import Flask, render_template, jsonify, request
import feedparser
import requests
from html.parser import HTMLParser
import re

app = Flask(__name__)

# Cache for parsed release notes
# Structure: { "last_updated": datetime/timestamp, "data": [...] }
cache = {
    "data": None,
    "last_updated": None
}

class ReleaseNotesParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections = []
        self.current_type = "Update"
        self.current_content = []
        self.recording = True
        self.has_h3 = False

    def handle_starttag(self, tag, attrs):
        if tag in ['h3', 'h4']:
            # Save the previous section if we had one and it has non-whitespace content
            content_str = "".join(self.current_content).strip()
            if content_str:
                self.sections.append({
                    'type': self.current_type,
                    'html': "".join(self.current_content)
                })
            self.current_content = []
            self.recording = False
            self.current_type_tag = tag
            self.has_h3 = True
        elif self.recording:
            attr_str = "".join([f' {k}="{v}"' for k, v in attrs])
            self.current_content.append(f"<{tag}{attr_str}>")

    def handle_endtag(self, tag):
        if tag in ['h3', 'h4']:
            pass
        elif self.recording:
            self.current_content.append(f"</{tag}>")

    def handle_data(self, data):
        if hasattr(self, 'current_type_tag'):
            self.current_type = data.strip()
            del self.current_type_tag
            self.recording = True
        elif self.recording:
            self.current_content.append(data)

    def close(self):
        super().close()
        content_str = "".join(self.current_content).strip()
        if content_str:
            self.sections.append({
                'type': self.current_type,
                'html': "".join(self.current_content)
            })

def clean_html_to_text(html_content):
    # Strip HTML tags to get clean plain text for tweets/summaries
    text = re.sub('<[^<]+?>', '', html_content)
    # Normalize whitespace
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def fetch_and_parse_feed(force_refresh=False):
    global cache
    
    if not force_refresh and cache["data"] is not None:
        return cache["data"]
        
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        
        # Parse XML
        feed = feedparser.parse(response.content)
        
        all_updates = []
        update_id_counter = 1
        
        for entry in feed.entries:
            date_str = entry.get('title', 'Unknown Date')
            entry_link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
            html_content = entry.content[0].value if 'content' in entry else entry.get('summary', '')
            
            # Parse sections inside the entry HTML
            parser = ReleaseNotesParser()
            parser.feed(html_content)
            parser.close()
            
            for section in parser.sections:
                category = section['type']
                sec_html = section['html']
                sec_text = clean_html_to_text(sec_html)
                
                all_updates.append({
                    'id': f"note-{update_id_counter}",
                    'date': date_str,
                    'category': category,
                    'html': sec_html,
                    'text': sec_text,
                    'link': f"{entry_link}#{date_str.replace(' ', '_').replace(',', '')}"
                })
                update_id_counter += 1
                
        cache["data"] = all_updates
        return all_updates
        
    except Exception as e:
        print(f"Error fetching feed: {e}")
        # If fetch fails, fallback to cache if available
        if cache["data"] is not None:
            return cache["data"]
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        data = fetch_and_parse_feed(force_refresh=force_refresh)
        return jsonify({
            'success': True,
            'count': len(data),
            'notes': data
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Run the server
    app.run(debug=True, port=5000)
