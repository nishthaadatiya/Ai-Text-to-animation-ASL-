import os
import string
import time
import urllib.request
import traceback
from selenium import webdriver
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from os.path import expanduser
from selenium.webdriver.chrome.service import Service

# ========== CONFIG ==========
MASTER_FOLDER = expanduser("~/Desktop/sign_videos_N-Z")
os.makedirs(MASTER_FOLDER, exist_ok=True)

BASE_BROWSE_URL = "https://www.signingsavvy.com/browse/"
VIDEO_ELEMENT_ID = "video-1_html5_api"
TIMEOUT = 10
PAGE_LOAD_TIMEOUT = 30
HEADLESS = True

# ========== SETUP LOG FILES ==========
log_downloaded = os.path.join(MASTER_FOLDER, "downloaded_words_N_Z.txt")
log_pretty = os.path.join(MASTER_FOLDER, "downloaded_words_pretty_N_Z.txt")
log_failed = os.path.join(MASTER_FOLDER, "failed_words_N_Z.txt")

downloaded_words = set()
failed_urls = set()

# Load previously downloaded and failed words
if os.path.exists(log_downloaded):
    with open(log_downloaded) as f:
        downloaded_words = set(w.strip() for w in f.readlines())

if os.path.exists(log_failed):
    with open(log_failed) as f:
        failed_urls = set(line.strip() for line in f.readlines())

log_file = open(log_downloaded, "a")
log_file_pretty = open(log_pretty, "a")
log_file_failed = open(log_failed, "a")

# ========== HELPER: SETUP DRIVER ==========
def create_driver():
    chrome_options = Options()
    if HEADLESS:
        chrome_options.add_argument("--headless=new")
        chrome_options.add_argument("--disable-gpu")
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
    
    chromedriver_path = expanduser("~/Downloads/chromedriver-mac-arm64 3/chromedriver")
    if not os.path.exists(chromedriver_path):
        raise FileNotFoundError(f"ChromeDriver not found at: {chromedriver_path}")

    service = Service(executable_path=chromedriver_path)
    driver = webdriver.Chrome(service=service, options=chrome_options)
    driver.set_page_load_timeout(PAGE_LOAD_TIMEOUT)
    return driver

driver = create_driver()

# ========== MAIN LOOP ==========
try:
    for letter in string.ascii_uppercase[13:]:  # N to Z
        print(f"\n--- Processing letter {letter} ---")
        letter_url = BASE_BROWSE_URL + letter
        letter_dir = os.path.join(MASTER_FOLDER, letter)
        os.makedirs(letter_dir, exist_ok=True)

        try:
            driver.get(letter_url)
            WebDriverWait(driver, TIMEOUT).until(
                EC.presence_of_all_elements_located((By.CSS_SELECTOR, ".search_results a"))
            )
            word_links = driver.find_elements(By.CSS_SELECTOR, ".search_results a")
            word_urls = [link.get_attribute("href") for link in word_links]

            for word_url in word_urls:
                try:
                    if word_url in failed_urls:
                        continue

                    word_name = word_url.split("/sign/")[1].split("/")[0].replace("+", "_")
                    if word_name in downloaded_words:
                        print(f"  [✓] Already downloaded: {word_name}")
                        continue

                    file_path = os.path.join(letter_dir, f"{word_name}.mp4")
                    if os.path.exists(file_path):
                        print(f"  [✓] File exists: {word_name}")
                        continue

                    try:
                        driver.get(word_url)
                        WebDriverWait(driver, TIMEOUT).until(
                            lambda d: d.find_element(By.ID, VIDEO_ELEMENT_ID).get_attribute("src")
                        )
                        time.sleep(1)
                        video_element = driver.find_element(By.ID, VIDEO_ELEMENT_ID)
                        video_src = video_element.get_attribute("src")

                        print(f"  [↓] Downloading: {word_name}")
                        urllib.request.urlretrieve(video_src, file_path)

                        log_file.write(word_name + "\n")
                        log_file.flush()
                        downloaded_words.add(word_name)

                        pretty_word = word_name.replace("_", " ")
                        log_file_pretty.write(pretty_word + "\n")
                        log_file_pretty.flush()

                    except (TimeoutException, WebDriverException) as e:
                        raise e  # Will be handled by outer try

                except Exception as e:
                    print(f"  [!] Failed to process {word_url}: {e}")
                    log_file_failed.write(word_url + "\n")
                    log_file_failed.flush()
                    failed_urls.add(word_url)

        except Exception as e:
            print(f"[!] Failed to load letter page {letter_url}: {e}")
            log_file_failed.write(f"# Failed letter page: {letter_url}\n")

except KeyboardInterrupt:
    print("\n[!] Interrupted by user.")
except Exception as e:
    print(f"[!] Unexpected error: {e}")
    traceback.print_exc()
finally:
    driver.quit()
    log_file.close()
    log_file_pretty.close()
    log_file_failed.close()
    print("\n✅ Done downloading letters N–Z (resumable and safe).")
