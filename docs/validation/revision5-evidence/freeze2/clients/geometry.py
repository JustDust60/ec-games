"""Independent integer-grid checks of published canonical castle geometry."""
from collections import deque

GEOMETRY_FIELDS = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food')


def inspect_geometry(course):
    width, height = course['width'], course['height']
    assert width == 100 and height == 80, 'Expected canonical five by four room grid'
    def blocked(x, y):
        return any(left <= x <= left + w and top <= y <= top + h
                   for left, top, w, h in course['walls'])
    walkable = {(x, y) for x in range(width + 1) for y in range(height + 1) if not blocked(x, y)}
    start = tuple(course['start'])
    assert all(int(value) == value for value in start)
    start = tuple(map(int, start))
    target_x, target_y = course['target']
    radius_squared = course['target_radius'] ** 2
    queue = deque([(start, 0)]) if start in walkable else deque()
    visited = {start} if queue else set()
    shortest = None
    while queue:
        (x, y), distance = queue.popleft()
        if (x - target_x) ** 2 + (y - target_y) ** 2 <= radius_squared:
            shortest = distance
            break
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                other = (x + dx, y + dy)
                if (dx or dy) and other in walkable and other not in visited:
                    visited.add(other)
                    queue.append((other, distance + 1))
    rooms = {(col, row): (20 * col + 10, 20 * row + 10) for col in range(5) for row in range(4)}
    graph = {room: set() for room in rooms}
    for (col, row), (x, y) in rooms.items():
        for other in ((col + 1, row), (col, row + 1)):
            if other not in rooms:
                continue
            # Door apertures may be offset; scan the complete shared room border.
            if other[0] != col:
                border = 20 * (col + 1)
                open_door = any(all((border + offset, yy) in walkable for offset in (-1, 0, 1))
                    for yy in range(20 * row + 1, 20 * row + 20))
            else:
                border = 20 * (row + 1)
                open_door = any(all((xx, border + offset) in walkable for offset in (-1, 0, 1))
                    for xx in range(20 * col + 1, 20 * col + 20))
            if open_door:
                graph[(col, row)].add(other)
                graph[other].add((col, row))
    start_room = (start[0] // 20, start[1] // 20)
    target_room = (int(target_x) // 20, int(target_y) // 20)
    assert start_room in graph and target_room in graph
    room_queue = deque([(start_room, 0)])
    room_seen = {start_room}
    room_distance = None
    while room_queue:
        room, distance = room_queue.popleft()
        if room == target_room:
            room_distance = distance
        for other in graph[room]:
            if other not in room_seen:
                room_seen.add(other)
                room_queue.append((other, distance + 1))
    return {'connected': shortest is not None, 'physical_shortest': shortest,
        'dead_ends': sum(len(neighbors) == 1 and room not in (start_room, target_room)
                         for room, neighbors in graph.items()),
        'room_edges': sum(map(len, graph.values())) // 2, 'room_route': room_distance,
        'room_graph_connected': len(room_seen) == len(graph)}


def slow_arrival_proof(evidence):
    positive = []
    for entry in evidence['recipes']:
        if entry['recipe']['pace'] == 1:
            for profile, counts in enumerate(entry['repeats']):
                for repeat, count in enumerate(counts):
                    if count > 0:
                        positive.append({'recipe': entry['recipe'], 'profile': profile,
                                         'repeat': repeat, 'arrivals': count})
    return {'slow_feasible': bool(positive), 'positive_raw_counts': len(positive),
            'examples': positive[:3]}
