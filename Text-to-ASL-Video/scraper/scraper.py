import os
import string
import time
import urllib.request
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from os.path import expanduser
from selenium.webdriver.chrome.service import Service


# ========== CONFIG ==========
MASTER_FOLDER = expanduser("~/Desktop/sign_videos")
os.makedirs(MASTER_FOLDER, exist_ok=True)

BASE_BROWSE_URL = "https://www.signingsavvy.com/browse/"
VIDEO_ELEMENT_ID = "video-1_html5_api"
TIMEOUT = 10
HEADLESS = True

# ========== SETUP BROWSER ==========
log_path = os.path.join(MASTER_FOLDER, "downloaded_words.txt")
log_file = open(log_path, "a")  # append mode
log_path_pretty = os.path.join(MASTER_FOLDER, "downloaded_words_pretty.txt")
log_file_pretty = open(log_path_pretty, "a")  # append mode


chrome_options = Options()
if HEADLESS:
    chrome_options.add_argument("--headless")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")

# Space-safe path to ChromeDriver
chromedriver_path = expanduser("~/Downloads/chromedriver-mac-arm64 3/chromedriver")

# Escape space manually only if needed in a shell (not here)
if not os.path.exists(chromedriver_path):
    raise FileNotFoundError(f"ChromeDriver not found at: {chromedriver_path}")

service = Service(executable_path=chromedriver_path)
driver = webdriver.Chrome(service=service, options=chrome_options)


# ========== MAIN LOOP ==========
for letter in string.ascii_uppercase:
    print(f"\n--- Processing letter {letter} ---")
    letter_url = BASE_BROWSE_URL + letter
    letter_dir = os.path.join(MASTER_FOLDER, letter)
    os.makedirs(letter_dir, exist_ok=True)

    driver.get(letter_url)
    try:
        WebDriverWait(driver, TIMEOUT).until(
            EC.presence_of_all_elements_located((By.CSS_SELECTOR, ".search_results a"))
        )
        word_links = driver.find_elements(By.CSS_SELECTOR, ".search_results a")
        word_urls = [link.get_attribute("href") for link in word_links]

        for word_url in word_urls:
            try:
                driver.get(word_url)
                WebDriverWait(driver, TIMEOUT).until(
                    EC.presence_of_element_located((By.ID, VIDEO_ELEMENT_ID))
                )
                time.sleep(1)  # Buffer for stability

                video_element = driver.find_element(By.ID, VIDEO_ELEMENT_ID)
                video_src = video_element.get_attribute("src")

                word_name = word_url.split("/sign/")[1].split("/")[0].replace("+", "_")
                file_path = os.path.join(letter_dir, f"{word_name}.mp4")

                if os.path.exists(file_path):
                    print(f"  [✓] Skipping already downloaded: {word_name}")
                    continue

                print(f"  [↓] Downloading: {word_name}")
                urllib.request.urlretrieve(video_src, file_path)
                log_file.write(word_name + "\n")
                log_file.flush()  # optional, ensures it's written immediately
                pretty_word = word_name.replace("_", " ")
                log_file_pretty.write(pretty_word + "\n")
                log_file_pretty.flush()



            except Exception as e:
                print(f"  [!] Failed to process {word_url}: {e}")

    except Exception as e:
        print(f"[!] Failed to load letter page {letter_url}: {e}")

driver.quit()
log_file.close()
log_file_pretty.close()


print("\n✅ Done downloading all letters A–Z.")
