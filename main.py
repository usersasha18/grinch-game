import sys
import random
import pygame

pygame.init()

# ---------- Размер окна и основные настройки ----------
WIDTH, HEIGHT = 900, 600
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Winter Adventure")
clock = pygame.time.Clock()

# ---------- Цвета ----------
DARK = (20, 17, 38)
PURPLE = (65, 43, 82)
PINK = (220, 100, 160)
LIGHT = (255, 230, 240)
WHITE = (255, 255, 255)
GREEN = (40, 130, 75)
ORANGE = (255, 140, 0)

font = pygame.font.Font(None, 42)
big_font = pygame.font.Font(None, 85)
small_font = pygame.font.Font(None, 30)

# ---------- Язык и перевод ----------
LANGUAGES = {"ru": "ru", "bebebe": "bebebe"}
current_lang = "ru"


def bebebe(text: str) -> str:
    words = text.split()
    out = []
    for word in words:
        prefix, suffix = "", ""
        while word and not word[0].isalnum():
            prefix += word[0]
            word = word[1:]
        while word and not word[-1].isalnum():
            suffix = word[-1] + suffix
            word = word[:-1]
        out.append(prefix + "БЕБЕБЕ" + suffix)
    return " ".join(out)


def T(text: str) -> str:
    return bebebe(text) if current_lang == "bebebe" else text


def set_language(choice: str) -> str:
    global current_lang
    if choice in LANGUAGES:
        current_lang = LANGUAGES[choice]
        return "Язык переключён."
    return "Такого языка нет."


# ---------- Настройки ----------
music = True
brightness = 70
records = 0


def measure_volume() -> str:
    # pygame не записывает звук с микрофона, поэтому оставлена исходная заглушка.
    level = random.randint(0, 100)
    return f"Текущий уровень громкости: {level}% (заглушка, микрофон не опрошен)."


def change_brightness(delta: int) -> str:
    global brightness
    brightness = max(0, min(100, brightness + delta))
    return f"Яркость установлена на {brightness}% (заглушка, экран не изменён)."


# ---------- Снег и фон ----------
snow = []
for _ in range(100):
    snow.append([
        random.randint(0, WIDTH),
        random.randint(0, HEIGHT),
        random.randint(1, 3),
    ])


def draw_text(text, text_font, color, x, y):
    image = text_font.render(T(text), True, color)
    rect = image.get_rect(center=(x, y))
    screen.blit(image, rect)


def draw_background():
    screen.fill(DARK)

    for i in range(35):
        x = (i * 97) % WIDTH
        y = (i * 53) % HEIGHT
        pygame.draw.rect(screen, (100, 90, 150), (x, y, 4, 4))

    # Ёлка
    pygame.draw.rect(screen, (90, 45, 35), (430, 450, 40, 70))
    pygame.draw.polygon(screen, GREEN, [(450, 170), (340, 330), (560, 330)])
    pygame.draw.polygon(screen, (30, 110, 65), [(450, 250), (315, 430), (585, 430)])
    pygame.draw.polygon(screen, (20, 90, 55), [(450, 330), (290, 500), (610, 500)])

    for x, y in [(420, 290), (480, 320), (390, 390), (500, 410), (450, 460), (530, 360)]:
        pygame.draw.rect(screen, PINK, (x, y, 12, 12))

    pygame.draw.polygon(
        screen,
        (255, 220, 80),
        [(450, 120), (460, 150), (490, 150), (465, 170),
         (475, 200), (450, 180), (425, 200), (435, 170),
         (410, 150), (440, 150)],
    )

    for flake in snow:
        pygame.draw.rect(screen, WHITE, (flake[0], flake[1], flake[2], flake[2]))
        flake[1] += flake[2]
        if flake[1] > HEIGHT:
            flake[1] = 0
            flake[0] = random.randint(0, WIDTH)


def draw_button(text, y, width=300, x=300):
    mouse = pygame.mouse.get_pos()
    rect = pygame.Rect(x, y, width, 65)
    hover = rect.collidepoint(mouse)
    color = (110, 65, 130) if hover else PURPLE

    pygame.draw.rect(screen, PINK, (rect.x - 5, rect.y - 5, rect.width + 10, rect.height + 10))
    pygame.draw.rect(screen, color, rect)
    pygame.draw.rect(screen, LIGHT, rect, 3)
    draw_text(text, font, WHITE, rect.centerx, y + 32)
    return rect


# ---------- Платформер из первого кода ----------
def play_level(level_number: int) -> str:
    x, y, vy = 300, 100, 0
    on_ground = True
    running = True
    result = "playing"

    # Сохраняются исходные четыре параметра управления персонажем.
    GRAVITY = 0.8
    JUMP = -12
    FLOOR = 440
    SPD = 5

    while running:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                return "quit"
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                return "menu"

        keys = pygame.key.get_pressed()
        x += (keys[pygame.K_RIGHT] - keys[pygame.K_LEFT]) * SPD
        x = max(0, min(x, WIDTH - 40))

        if keys[pygame.K_SPACE] and on_ground:
            vy, on_ground = JUMP, False

        vy += GRAVITY
        y += vy

        if y + 60 >= FLOOR:
            y, vy, on_ground = FLOOR - 60, 0, True

        draw_background()
        draw_text(f"Уровень {level_number}", font, LIGHT, WIDTH // 2, 45)
        draw_text("← → движение   SPACE прыжок   ESC назад", small_font, WHITE, WIDTH // 2, 80)
        pygame.draw.rect(screen, ORANGE, (x, y, 40, 60))
        pygame.draw.line(screen, (200, 200, 200), (0, FLOOR), (WIDTH, FLOOR), 2)
        pygame.display.flip()
        clock.tick(60)

    return result


# ---------- Окно настроек ----------
def settings_page() -> str:
    global music
    status = ""
    status_timer = 0
    buttons = [
        (pygame.Rect(220, 170, 460, 55), "volume"),
        (pygame.Rect(220, 245, 220, 55), "brightness_down"),
        (pygame.Rect(460, 245, 220, 55), "brightness_up"),
        (pygame.Rect(220, 320, 460, 55), "language"),
        (pygame.Rect(220, 395, 460, 55), "back"),
    ]

    while True:
        dt = clock.tick(60)
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                return "quit"
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                return "menu"
            if event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
                for rect, action in buttons:
                    if rect.collidepoint(event.pos):
                        if action == "volume":
                            status = measure_volume()
                        elif action == "brightness_down":
                            status = change_brightness(-5)
                        elif action == "brightness_up":
                            status = change_brightness(5)
                        elif action == "language":
                            choice = "bebebe" if current_lang == "ru" else "ru"
                            status = set_language(choice)
                        elif action == "back":
                            return "menu"
                        status_timer = 4000

        if status:
            status_timer -= dt
            if status_timer <= 0:
                status = ""
                status_timer = 0

        draw_background()
        draw_text("=== Меню настроек ===", big_font, (210, 220, 255), WIDTH // 2, 85)
        draw_text(f"Яркость: {brightness}%", font, WHITE, WIDTH // 2, 135)

        labels = [
            "1. Измерить громкость звука",
            "−",
            "+",
            "3. Язык: русский / БЕБЕБЕ",
            "Назад",
        ]
        for (rect, _), label in zip(buttons, labels):
            mouse_over = rect.collidepoint(pygame.mouse.get_pos())
            color = (110, 65, 130) if mouse_over else PURPLE
            pygame.draw.rect(screen, PINK, rect.inflate(10, 10))
            pygame.draw.rect(screen, color, rect)
            pygame.draw.rect(screen, LIGHT, rect, 3)
            draw_text(label, font, WHITE, rect.centerx, rect.centery)

        if status:
            draw_text(status, small_font, WHITE, WIDTH // 2, 490)

        pygame.display.flip()


# ---------- Главное меню ----------
def run_game():
    global records
    page = "menu"
    selected_level = 1
    running = True

    while running:
        draw_background()

        if page == "menu":
            draw_text("WINTER ADVENTURE", big_font, LIGHT, WIDTH // 2, 85)
            menu_rects = {
                "play": draw_button("Играть", 220),
                "settings": draw_button("Настройки", 310),
                "records": draw_button("Рекорды", 400),
                "quit": draw_button("Выход", 490),
            }
        elif page == "levels":
            draw_text("ВЫБЕРИ УРОВЕНЬ", big_font, LIGHT, WIDTH // 2, 95)
            level_rects = {}
            for i in range(6):
                level = i + 1
                col, row = i % 3, i // 3
                level_rects[level] = draw_button(
                    f"Уровень {level}", 180 + row * 90, width=220, x=100 + col * 260
                )
            back_rect = draw_button("Назад", 430)
        elif page == "records":
            draw_text("РЕКОРДЫ", big_font, LIGHT, WIDTH // 2, 150)
            draw_text(f"Твой рекорд: {records}", font, WHITE, WIDTH // 2, 280)
            back_rect = draw_button("Назад", 400)
        elif page == "game_info":
            draw_text("ИГРА НАЧАЛАСЬ!", big_font, LIGHT, WIDTH // 2, 230)
            draw_text("Выбери уровень, чтобы начать приключение", font, WHITE, WIDTH // 2, 320)
            back_rect = draw_button("Назад", 420)

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
                continue
            if event.type != pygame.MOUSEBUTTONDOWN or event.button != 1:
                continue

            mouse = event.pos
            if page == "menu":
                if menu_rects["play"].collidepoint(mouse):
                    page = "levels"
                elif menu_rects["settings"].collidepoint(mouse):
                    result = settings_page()
                    if result == "quit":
                        running = False
                elif menu_rects["records"].collidepoint(mouse):
                    page = "records"
                elif menu_rects["quit"].collidepoint(mouse):
                    running = False
            elif page == "levels":
                selected = next((lvl for lvl, rect in level_rects.items() if rect.collidepoint(mouse)), None)
                if selected is not None:
                    selected_level = selected
                    result = play_level(selected_level)
                    if result == "quit":
                        running = False
                    else:
                        records += 1
                        page = "menu"
                elif back_rect.collidepoint(mouse):
                    page = "menu"
            elif page == "records":
                if back_rect.collidepoint(mouse):
                    page = "menu"
            elif page == "game_info":
                if back_rect.collidepoint(mouse):
                    page = "menu"

        pygame.display.flip()
        clock.tick(60)

    pygame.quit()
    sys.exit()


if __name__ == "__main__":
    run_game()
