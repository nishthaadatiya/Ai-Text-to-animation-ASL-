import os
import string
import time
import urllib.request
import socket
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
MASTER_FOLDER = expanduser("~/Desktop/sign_videos_H-M")
os.makedirs(MASTER_FOLDER, exist_ok=True)

BASE_BROWSE_URL = "https://www.signingsavvy.com/browse/"
VIDEO_ELEMENT_ID = "video-1_html5_api"
TIMEOUT = 30
DOWNLOAD_TIMEOUT = 30
HEADLESS = True

# ========== SETUP LOG FILES ==========
downloaded_log_path = os.path.join(MASTER_FOLDER, "downloaded_words_H_M.txt")
pretty_log_path = os.path.join(MASTER_FOLDER, "downloaded_words_pretty_H_M.txt")
failed_log_path = os.path.join(MASTER_FOLDER, "failed_H_M.txt")
crash_log_path = os.path.join(MASTER_FOLDER, "crash_log.txt")

downloaded_words = set()
failed_words = set()

# Load logs into memory
if os.path.exists(downloaded_log_path):
    with open(downloaded_log_path, "r") as f:
        downloaded_words = set(word.strip() for word in f.readlines())

if os.path.exists(failed_log_path):
    with open(failed_log_path, "r") as f:
        failed_words = set(url.strip() for url in f.readlines())

# Open log files for appending
log_file = open(downloaded_log_path, "a")
log_file_pretty = open(pretty_log_path, "a")
log_file_failed = open(failed_log_path, "a")
log_file_crash = open(crash_log_path, "a")

# ========== HELPER: DRIVER SETUP & RESET ==========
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
    return driver

driver = create_driver()
socket.setdefaulttimeout(DOWNLOAD_TIMEOUT)

# ========== MAIN LOOP ==========
try:
    for letter in string.ascii_uppercase[7:13]:  # H–M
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
                    if word_url in failed_words:
                        continue

                    word_name = word_url.split("/sign/")[1].split("/")[0].replace("+", "_")
                    file_path = os.path.join(letter_dir, f"{word_name}.mp4")

                    if word_name in downloaded_words or os.path.exists(file_path):
                        print(f"  [✓] Skipping already downloaded: {word_name}")
                        downloaded_words.add(word_name)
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

                        log_file_pretty.write(word_name.replace("_", " ") + "\n")
                        log_file_pretty.flush()

                    except (TimeoutException, WebDriverException) as browser_error:
                        print(f"  [!] Browser crash or timeout. Restarting driver...")
                        log_file_crash.write(f"[RESTART] {word_url}\n")
                        log_file_crash.write(traceback.format_exc() + "\n")
                        log_file_crash.flush()
                        driver.quit()
                        driver = create_driver()
                        continue  # Skip to next word_url

                except Exception as e:
                    print(f"  [!] Failed to process {word_url}: {e}")
                    log_file_failed.write(word_url + "\n")
                    log_file_failed.flush()
                    failed_words.add(word_url)

        except Exception as e:
            print(f"[!] Failed to load letter page {letter_url}: {e}")
            log_file_crash.write(f"[LETTER ERROR] {letter_url}\n")
            log_file_crash.write(traceback.format_exc() + "\n")
            log_file_crash.flush()

except KeyboardInterrupt:
    print("\n[!] Interrupted by user.")
except Exception as e:
    print(f"\n[!] Unexpected crash: {e}")
    log_file_crash.write(f"[UNEXPECTED ERROR] {str(e)}\n")
    log_file_crash.write(traceback.format_exc() + "\n")
    log_file_crash.flush()

finally:
    driver.quit()
    log_file.close()
    log_file_pretty.close()
    log_file_failed.close()
    log_file_crash.close()
    print("\n✅ Done or safely interrupted.")
