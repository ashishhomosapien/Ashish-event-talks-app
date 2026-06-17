import re
import requests
from flask import Flask, jsonify, render_template, send_from_directory
from xml.etree import ElementTree

app = Flask(__name__, static_folder='static', template_folder='templates')

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_release_notes(xml_content):
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    try:
        root = ElementTree.fromstring(xml_content)
    except Exception as e:
        print(f"Error parsing XML: {e}")
        return []
    
    entries = []
    
    for entry_el in root.findall('atom:entry', namespaces):
        title_el = entry_el.find('atom:title', namespaces)
        updated_el = entry_el.find('atom:updated', namespaces)
        link_el = entry_el.find('atom:link', namespaces)
        content_el = entry_el.find('atom:content', namespaces)
        
        date_str = title_el.text if title_el is not None else "Unknown Date"
        updated_val = updated_el.text if updated_el is not None else ""
        link_url = link_el.attrib.get('href', '') if link_el is not None else ""
        html_content = content_el.text if content_el is not None else ""
        
        # Split by h3 headers to separate individual updates on the same date
        matches = list(re.finditer(r'<h3[^>]*>(.*?)</h3>', html_content, re.IGNORECASE))
        
        entry_updates = []
        if matches:
            for i, match in enumerate(matches):
                category = match.group(1).strip()
                start_pos = match.end()
                end_pos = matches[i+1].start() if i+1 < len(matches) else len(html_content)
                update_html = html_content[start_pos:end_pos].strip()
                
                # Create a plain text version for tweets
                clean_text = re.sub(r'<[^>]+>', '', update_html)
                clean_text = re.sub(r'\s+', ' ', clean_text).strip()
                
                entry_updates.append({
                    'id': f"{date_str.replace(' ', '_')}_{i}",
                    'category': category,
                    'html': update_html,
                    'text': clean_text
                })
        else:
            # Fallback if no h3 is present
            clean_text = re.sub(r'<[^>]+>', '', html_content)
            clean_text = re.sub(r'\s+', ' ', clean_text).strip()
            entry_updates.append({
                'id': f"{date_str.replace(' ', '_')}_0",
                'category': 'General',
                'html': html_content,
                'text': clean_text
            })
            
        entries.append({
            'date': date_str,
            'updated': updated_val,
            'link': link_url,
            'updates': entry_updates
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        notes = parse_release_notes(response.content)
        return jsonify({'success': True, 'data': notes})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
